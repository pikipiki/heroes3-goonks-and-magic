import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import {
  artifactPieceName,
  careerChoiceName,
} from '../../web/advanced-classes-locales.mjs'

import { requireFixture } from './node-fixture.mts'
import type { NodeFixtureJson } from './node-fixture.types.mts'

declare const JSON: NodeFixtureJson

const content = new URL('../../mod/tum-era/content/', import.meta.url)

const read: (
  file: string,
) => Record<string, string | { text: { name: string } }> = (file: string) =>
  requireFixture(
    JSON.parse(readFileSync(new URL(file, content), 'utf8')),
    'classLabels',
  )

const prefix = 'tum-era.commander.role.'

it.each([
  ['english', false],
  ['french', true],
])('matches the native %s career and artefact labels', (language, french) => {
  const careers = read(`translation/tum-era-ui-${language}.json`)

  const messages = requireFixture(
    JSON.parse(
      readFileSync(
        new URL(`../../src/i18n/${french ? 'fr' : 'en'}.json`, import.meta.url),
        'utf8',
      ),
    ),
    'phrases',
  )

  expect(messages['progression.career']).toBe(careers[prefix + 'title'])
  expect(messages['progression.careerPrompt']).toBe(careers[prefix + 'choose'])

  for (const [key, name] of Object.entries(careers)) {
    const role = Number(key.slice(prefix.length))

    if (key.startsWith(prefix) && Number.isInteger(role))
      expect(careerChoiceName({ label: '', career: { role } }, french)).toBe(
        name,
      )
  }

  expect(careerChoiceName({ label: 'Legacy' }, french)).toBe('Legacy')

  const artifacts = read('config/acm-class-artifacts.json')
  const frenchNames = read('translation/acm-class-artifacts-french.json')

  for (const [key, artifact] of Object.entries(artifacts)) {
    if (typeof artifact !== 'object') {
      throw new Error('Missing artifact details')
    }

    const name = artifact.text.name
    const translated = frenchNames[`artifact.tum-era.${key}.name`]

    if (typeof translated !== 'string') {
      throw new Error('Missing artifact name')
    }

    expect(artifactPieceName(french ? name : translated, french)).toBe(
      french ? translated : name,
    )
  }

  expect(artifactPieceName('Unknown object', french)).toBe('Unknown object')
})
