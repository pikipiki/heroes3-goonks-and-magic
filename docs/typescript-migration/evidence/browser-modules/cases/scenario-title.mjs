import {
  combinations,
  createRandom,
  inEachLanguage,
  oddValues,
} from '../inputs.mjs'

const titles = [
  'Ãåðîè 3',
  'Ãåðî',
  'Ãåðîÿ и мир',
  'Герои меча и магии',
  'Château d’été',
  'ÀÁÂÃÄ-ÅÆÇÈÉ ÿþýüû',
  '¿ÀÁÂÃ',
  '000 - Château Goonk',
  'Goonks',
  'Goonks Online',
  'goonks',
  'Autosave',
  'autosave',
  'Tour 4',
  ...oddValues,
]
const items = [
  undefined,
  null,
  {},
  ...combinations({ name: titles, scenario: ['', undefined, ...titles] }),
]

function createPage() {
  const create = (tag) => ({
    tag,
    attributes: [],
    setAttribute(...attribute) {
      this.attributes.push(attribute)
    },
    replaceChildren(...children) {
      this.children = children.map((child) =>
        typeof child === 'object' ? { ...child } : child,
      )
    },
  })
  return { createElement: create }
}

function writeTitle(module, title, suffix) {
  const page = globalThis.document
  globalThis.document = createPage()
  try {
    const node = globalThis.document.createElement('span')
    const result = module.writeSelectionTitle(node, title, ...suffix)
    return [result, node.attributes, JSON.stringify(node.children)]
  } finally {
    if (page === undefined) delete globalThis.document
    else globalThis.document = page
  }
}

export default function* scenarioTitleCases() {
  const { text } = createRandom(24)
  const alphabet = [...'ÀÁÂÃåðîÿ¿Ā aZ1-ЀӿԀ']
  for (const title of [
    ...titles,
    ...Array.from({ length: 4000 }, () => text(alphabet, 14)),
  ])
    yield [`title ${String(title)}`, (module) => module.scenarioTitle(title)]
  for (const name of titles)
    yield [`visible ${name}`, (module) => module.isVisibleScenario({ name })]
  for (const item of items) {
    const label = JSON.stringify(item)
    yield [
      `save ${label}`,
      inEachLanguage((module) => module.savedGameTitle(item)),
    ]
    for (const mode of ['load', 'new', undefined])
      for (const customMap of [true, false])
        yield [
          `selection ${mode} ${customMap} ${label}`,
          inEachLanguage((module) => [
            module.selectionTitle({ mode, customMap }, item, 'Ãåðîè'),
            module.selectionTitle({ mode, customMap }, item, 'Autosave'),
            module.selectionTitle({ mode, customMap }, item),
          ]),
        ]
  }
  for (const scenario of titles)
    for (const detail of ['', 'Tour 4', undefined])
      for (const suffix of [[], ['.']])
        yield [
          `write ${scenario} ${detail} ${suffix}`,
          (module) => writeTitle(module, { scenario, detail }, suffix),
        ]
}
