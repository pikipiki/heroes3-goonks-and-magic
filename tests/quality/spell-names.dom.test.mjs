import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'
import { createTranslator } from '../../web/i18n.mjs'

const root = resolve(import.meta.dirname, '../..')

const readText = (file) => readFile(resolve(root, file), 'utf8')

const readJson = async (file) => JSON.parse(await readText(file))

async function loadTranslator() {
  const [dictionary, aliases] = await Promise.all([
    readJson('web/i18n-dictionary.json'),
    readJson('web/i18n-aliases.json'),
  ])
  const known = new Set([
    ...Object.keys(dictionary),
    ...Object.values(dictionary),
    ...Object.keys(aliases),
    ...Object.values(aliases),
  ])

  return { known, translate: createTranslator(dictionary, aliases) }
}

const spellNames = (texts) =>
  [...texts.matchAll(/"spell\.[\w:.-]+\.name"\s*:\s*"([^"]+)"/g)].map(
    ([, name]) => name,
  )

it('translates a spell name whole or leaves it whole', async () => {
  const { known, translate } = await loadTranslator()
  const sources = await Promise.all(
    [
      'mod/goonk/Content/translation/h3-french.json',
      'mod/wake-of-gods/content/translation/english.json',
      'work/vcmi-wasm/Mods/vcmi/Content/config/english.json',
    ].map(readText),
  )
  const names = [...sources.flatMap(spellNames), 'Symbiosis with Trees']

  expect(names).toContain('Dispel Helpful Spells')

  const mixed = names.filter(
    (name) => !known.has(name) && translate(name, 'fr') !== name,
  )

  expect(mixed).toEqual([])
})

it.each([
  ['Dispel Helpful Spells', 'Dissipation des sorts bénéfiques'],
  ['Catapult shot', 'Tir de catapulte'],
  ['Summon Demons', 'Invocation de démons'],
  ['Summon Red Dragon', 'Invocation de dragon rouge'],
  ['Gold Tower Arrow', 'Flèche de la tour d’or'],
  ['Symbiosis with Trees', 'Symbiose avec les arbres'],
])('shows %s as %s in French', async (english, french) => {
  const { translate } = await loadTranslator()

  expect(translate(english, 'fr')).toBe(french)
  expect(translate(french, 'fr')).toBe(french)
  expect(translate(english, 'en')).toBe(english)
})
