import { readFileSync } from 'node:fs'
import { createRandom, oddValues } from '../inputs.mjs'
import { freshCopy, openPage } from '../page-fixture.mjs'
import { settle } from '../virtual-clock.mjs'

const symbol = Symbol.for('heroes-goonk.locale-session')
const readCatalogue = (name) =>
  JSON.parse(
    readFileSync(
      new URL(`../../../../../web/${name}.json`, import.meta.url),
      'utf8',
    ),
  )
const dictionary = readCatalogue('i18n-dictionary')
const aliases = readCatalogue('i18n-aliases')
const literal = { en: ['Rock', 'Paladin'], fr: ['Gremlin de Noël'] }
const phrases = [...Object.entries(dictionary), ...Object.entries(aliases)]
  .flat()
  .concat(literal.en, literal.fr)
const languages = ['fr', 'en', 'de', undefined]
const joints = [' ', ' · ', '', '. ', ' HP ', 'PV', ' (', ') ', 'é', '1', '_']

const translators = new WeakMap()
function realTranslators(module) {
  if (!translators.has(module))
    translators.set(module, [
      module.createTranslator(dictionary, aliases),
      module.createTranslator(dictionary, aliases, literal),
      module.createTranslator(dictionary),
    ])
  return translators.get(module)
}

const translateAll = (module, text) =>
  realTranslators(module).flatMap((translate) =>
    languages.map((language) => translate(text, language)),
  )

function randomCatalogue(random, alphabet) {
  const catalogue = {}
  for (let index = random.next(9); index > 0; index--)
    catalogue[random.text(alphabet, 6)] = random.text(alphabet, 6)
  return catalogue
}

function* smallCatalogues() {
  const random = createRandom(71)
  for (let index = 0; index < 20000; index++) {
    const alphabet = random.pick(['aab ', 'abé H', 'ab1-', 'PVH '])
    const input = [
      randomCatalogue(random, alphabet),
      randomCatalogue(random, alphabet),
      {
        en: [random.text(alphabet, 5)],
        fr: [random.text(alphabet, 5), random.text(alphabet, 5)],
      },
    ].slice(0, 1 + random.next(3))
    const texts = Array.from({ length: 6 }, () => random.text(alphabet, 24))
    yield [
      `catalogue ${index}`,
      (module) => {
        const translate = module.createTranslator(...input)
        return texts.flatMap((text) =>
          languages.map((language) => translate(text, language)),
        )
      },
    ]
  }
}

const answers = {
  dictionary: {
    Retour: 'Back',
    Fermer: 'Close',
    'Points de vie': 'Health',
    Roche: 'Rock',
  },
  aliases: { Cancel: 'Annuler' },
}
const words = [
  'Back',
  'Retour',
  'Close it',
  'Fermer · 10 PV',
  '10 HP',
  'Cancel',
  'Annuler',
  'Health',
  'Rock',
  'Roche',
  '',
  'Goonk',
]
const markup = `<main id="one" title="Back"><p>Retour</p><!-- Back -->
<code>Back</code><span translate="no" title="Back">Back<i>Close</i></span></main>
<input placeholder="Cancel" aria-label="HP" title=""><style>.Back{}</style>`

function answerCatalogue(kind) {
  return async (url) => {
    const name = String(url).includes('aliases') ? 'aliases' : 'dictionary'
    if (kind === 'offline') throw new Error('offline')
    if (kind === name) return { ok: false, status: 404 }
    return { ok: true, json: async () => answers[name] }
  }
}

function changePage(page, random) {
  const { document } = page
  const elements = [...document.body.querySelectorAll('*')]
  const element = random.pick(elements)
  const name = random.pick(['title', 'aria-label', 'placeholder', 'alt'])
  const word = random.pick(words)
  const changes = [
    () => element.setAttribute(name, word),
    () => element.removeAttribute(name),
    () => element.append(document.createTextNode(word)),
    () => (element.firstChild ? (element.firstChild.nodeValue = word) : null),
    () => {
      const child = document.createElement(random.pick(['b', 'code', 'p']))
      child.title = word
      child.textContent = random.pick(words)
      element.append(child)
    },
    () => document.body.append(elements[0]),
  ]
  random.pick(changes)()
}

async function playPage(address, seed) {
  const random = createRandom(seed)
  const session = globalThis[symbol]
  const language = random.pick(['fr', 'en'])
  Object.assign(session, {
    language,
    engineLanguage: language,
    observer: null,
    pendingStart: false,
    redraw: () => {},
  })
  const kind = random.pick(['', '', '', '', 'dictionary', 'aliases', 'offline'])
  const journal = []
  const page = openPage(markup, { fetch: answerCatalogue(kind) })
  const { document, window } = page
  const nativeError = console.error
  console.error = (...event) => journal.push(event.map(String))
  if (random.next(4) === 0)
    Object.defineProperty(document, 'readyState', {
      configurable: true,
      value: 'loading',
    })
  window.addEventListener('goonk-language', ({ detail }) =>
    journal.push(detail),
  )
  const record = () => journal.push(document.documentElement.outerHTML)
  try {
    const modules = [await freshCopy(address), await freshCopy(address)]
    record()
    document.dispatchEvent(new window.Event('DOMContentLoaded'))
    record()
    for (let step = 0; step < 14; step++) {
      const module = random.pick(modules)
      const turn = random.next(8)
      if (turn === 0)
        journal.push(module.setLanguage(random.pick(['fr', 'en', 'de'])))
      else if (turn === 1)
        module.setEngineLanguage(random.pick(['fr', 'en', undefined]))
      else changePage(page, random)
      record()
      await settle()
      record()
      journal.push(module.translate(random.pick(words)), module.getLanguage())
    }
    session.observer?.disconnect()
    return [
      journal,
      session.pendingStart,
      !!session.observer,
      window.localStorage.getItem('heroes-goonk.language'),
    ]
  } finally {
    console.error = nativeError
    page.close()
    session.redraw = () => {}
  }
}

export default function* i18nCases() {
  const random = createRandom(29)
  for (const value of [...oddValues, 'PV', 'HP', 'xPV', 'PV HP PV', 'HP,PV'])
    yield [`value ${String(value)}`, (module) => translateAll(module, value)]
  for (const phrase of phrases)
    yield [`phrase ${phrase}`, (module) => translateAll(module, phrase)]
  for (let index = 0; index < 1500; index++) {
    const text = Array.from(
      { length: 1 + random.next(4) },
      () => random.pick(phrases) + random.pick(joints),
    ).join('')
    yield [`sentence ${index}`, (module) => translateAll(module, text)]
  }
  yield* smallCatalogues()
  for (let seed = 1; seed <= 600; seed++)
    yield [`page ${seed}`, (_module, address) => playPage(address, seed)]
}
