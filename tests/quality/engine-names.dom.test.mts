import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { required } from '../../src/browser/required-value.mts'

import type { LocaleSession } from '../../src/browser/locale-state.mts'

const session = Symbol.for('heroes-goonk.locale-session')

declare const globalThis: typeof global & { readonly [session]?: LocaleSession }

const root = resolve(import.meta.dirname, '../..')

const readJson: (file: string) => Promise<unknown> = async (
  file,
): Promise<unknown> => JSON.parse(await readFile(resolve(root, file), 'utf8'))

const englishNames = [
  'Paladin',
  'Royal Paladins',
  "Shaman's Puppet",
  'Rock',
  'Subterranean Rocks',
]
const frenchNames = ['Archers squelettes', 'Gremlin de Noël']

const discardSession: () => void = () => {
  globalThis[session]?.observer?.disconnect()
  Reflect.deleteProperty(globalThis, session)
}

beforeEach(() => {
  discardSession()
  vi.resetModules()
  localStorage.clear()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (address: string | URL): Promise<Response> => {
      const file = new URL(address).pathname.split('/').at(-1)

      return new Response(
        await readFile(
          resolve(root, 'web', required(file, 'local catalogue name')),
        ),
      )
    }),
  )
})

afterEach(() => {
  discardSession()
  vi.unstubAllGlobals()
  localStorage.clear()
})

it('keeps the names the engine already gives in the displayed language', async () => {
  const { setEngineLanguage, translate } = await import('../../web/i18n.mjs')

  for (const name of englishNames) expect(translate(name)).toBe(name)

  expect(translate('À placer · 👑 Paladin')).toBe('To place · 👑 Paladin')
  expect(translate('Sort')).toBe('Spell')

  setEngineLanguage('fr')

  for (const name of frenchNames) expect(translate(name, 'fr')).toBe(name)

  expect(translate('Crusader', 'fr')).toBe('Paladin')
  expect(translate('Paladin')).toBe('Crusader')
  expect(translate('Rocks')).toBe('Rocs')
})

it('follows the language saved when the engine starts', async () => {
  localStorage.setItem('heroes-goonk.language', 'fr')

  const { translate } = await import('../../web/i18n.mjs')

  expect(translate('Gremlins de Noël')).toBe('Gremlins de Noël')
  expect(translate('Paladin', 'en')).toBe('Crusader')
})

it.each([
  ['en', 'english'],
  ['fr', 'french'],
])('renames no Wake of Gods creature in %s', async (language, file) => {
  localStorage.setItem('heroes-goonk.language', language)

  const { translate } = await import('../../web/i18n.mjs')
  const texts = await readJson(
    `mod/wake-of-gods/content/translation/${file}.json`,
  )

  if (typeof texts !== 'object' || texts === null) {
    throw new Error('Expected the Wake of Gods catalogue')
  }

  const names = Object.entries(texts)
    .filter(([key]) => /^creatures\..*\.name\./.test(key))
    .map(([, name]: readonly [string, unknown]) => name)

  expect(names).toContain('Paladin')

  for (const name of names) {
    if (typeof name !== 'string') {
      throw new Error('Expected a Wake of Gods creature name')
    }

    expect(translate(name)).toBe(name)
  }
})
