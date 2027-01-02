import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { required } from '../../src/browser/required-value.mts'
import { requireFixture } from './node-fixture.mts'

import type { ClosureActor, ClosureFile } from './node-dwelling-fixtures.mts'

const CLOSURE_PATHS: Record<ClosureFile, string> = {
  dwellingClosure: 'dwelling-closure-review.json',
  dwellingActors: 'content/config/source-dwelling-actors.candidate.json',
  dwellingSpells: 'content/config/source-dwelling-spells.candidate.json',
}

export function readClosureFile<Name extends ClosureFile>(
  output: string,
  schema: Name,
): ReturnType<typeof requireFixture<Name>> {
  const contents: unknown = JSON.parse(
    readFileSync(join(output, CLOSURE_PATHS[schema]), 'utf8'),
  )

  return requireFixture(contents, schema)
}

export function closureActor(
  actors: readonly ClosureActor[],
  sourceId: number,
): ClosureActor {
  const actor = actors.find((entry) => entry.sourceId === sourceId)

  return required(actor, 'dwelling actor ' + sourceId)
}

export function dwellingFields(text: string): Record<string, number> {
  const lines = text.trim().split(/\r?\n/u)
  const fields = lines.map((line) => line.split('=').map((part) => part.trim()))
  const entries = fields.map(([name, value]): [string, number] => [
    required(name, 'field name'),
    Number(value),
  ])

  return Object.fromEntries(entries)
}
