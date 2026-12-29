import { existsSync, readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

import { z } from 'zod'

import type { ResolveHookSync } from 'node:module'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const REGISTRY = new URL(
  '../../docs/typescript-migration/inventory-current.json',
  import.meta.url,
)
const LEGACY_FIXTURE =
  /^work\/browser-tests\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.mjs$/u
const ACTIVE_ROLES = new Set([
  'active_source',
  'active_test',
  'active_tool',
  'design_prototype',
])
const ENTRY = z.object({
  role: z.string(),
  javascriptPredecessor: z.string().optional(),
})
const INVENTORY = z.record(z.string(), ENTRY)

function knownFixtures(): ReadonlySet<string> {
  const parsed: unknown = JSON.parse(readFileSync(REGISTRY, 'utf8'))
  const migrations = new Set<string>()
  for (const [typed, { role, javascriptPredecessor }] of Object.entries(
    INVENTORY.parse(parsed),
  )) {
    if (!javascriptPredecessor || !ACTIVE_ROLES.has(role)) {
      continue
    }

    const sameFixture =
      javascriptPredecessor.replace(/\.mjs$/u, '.mts') === typed
    if (sameFixture && LEGACY_FIXTURE.test(javascriptPredecessor)) {
      migrations.add(javascriptPredecessor)
    }
  }

  return migrations
}

const FIXTURES = knownFixtures()

function fixtureAddress(
  specifier: string,
  parent: string | undefined,
): URL | undefined {
  const relativePath = specifier.startsWith('./') || specifier.startsWith('../')
  if (!relativePath || !parent?.startsWith('file:')) {
    return undefined
  }

  const requested = new URL(specifier, parent)
  const filename = fileURLToPath(requested)
  const name = relative(ROOT, filename).split(sep).join('/')
  if (!FIXTURES.has(name) || existsSync(filename)) {
    return undefined
  }

  requested.pathname = requested.pathname.replace(/\.mjs$/u, '.mts')

  return requested
}

const resolveFixture: ResolveHookSync = (specifier, context, next) => {
  const address = fixtureAddress(specifier, context.parentURL)

  return next(address?.href ?? specifier, context)
}

registerHooks({ resolve: resolveFixture })
