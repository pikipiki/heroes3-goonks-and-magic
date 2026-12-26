import { localeSession } from '../../../../../generated/web/locale-state.mjs'
import { createRandom, inEachLanguage, oddValues } from '../inputs.mjs'
import { openPage } from '../page-fixture.mjs'

const amounts = [
  0,
  1,
  -1,
  999,
  1000,
  -1000,
  1590,
  99999,
  100000,
  -100000,
  999999,
  1e6,
  2550000,
  -2550000,
  1.9,
  '12',
  'x',
  null,
  undefined,
  NaN,
  Infinity,
]
const icons = [
  'mithril.png',
  '\\Mithril.png',
  '/sub/dust.png',
  '../secret.png',
  'absent.png',
  '',
  undefined,
]
const scopes = ['', undefined, 'wog', 'wog.core', 'Other']
const entries = [
  { path: 'mods/wog/mods/core/content/sprites/mithril.png', url: 'blob:one' },
  { path: 'mods\\wog\\content\\sprites2x\\Mithril.png', url: 'blob:two' },
  { path: 'mods/wog/content/sprites/mithril.png', url: 'blob:three' },
  { path: 'mods/other/content/sprites/sub/dust.png', url: 'blob:four' },
  { path: 'sprites/sub/dust.png' },
  { path: 'mods/other/content/sprites2x/absent.png' },
]

const createType = (random) =>
  random.pick([
    {},
    null,
    undefined,
    {
      id: random.pick([undefined, 7, 1.5, 'k', 12]),
      key: random.pick([undefined, '', 'mithril', 'dust']),
      name: random.pick([undefined, '', 'Mithril', 'Poussière']),
      scope: random.pick(scopes),
      icon: random.pick(icons),
    },
  ])

const createTypes = (random) =>
  random.pick([
    undefined,
    null,
    'text',
    Array.from({ length: random.next(11) }, () => createType(random)),
    Array.from({ length: 7 + random.next(4) }, () => createType(random)),
  ])

const createValues = (random) =>
  random.next(8)
    ? Array.from({ length: 5 + random.next(6) }, () => random.pick(amounts))
    : random.pick([undefined, null, 5, []])

function* descriptions() {
  const random = createRandom(31)
  for (let index = 0; index < 20000; index++) {
    const values = createValues(random)
    const types = createTypes(random)
    const language = random.pick([undefined, 'fr', 'en', 'de'])
    yield [
      `resources ${index}`,
      inEachLanguage((module) => [
        module.resourceDescriptors(values, types, language),
        module.formatResourceCost(values, types),
        module
          .resourceDescriptors(values, types, language)
          .map((resource) =>
            module.resourceIconURL(resource, entries).slice(-24),
          ),
      ]),
    ]
  }
}

function playRows(module, seed) {
  const random = createRandom(seed)
  const page = openPage('<section></section>')
  const container = page.document.querySelector('section')
  const journal = []
  const values = Array.from({ length: 7 + random.next(3) }, () =>
    random.pick(amounts),
  )
  const types = Array.from({ length: 10 }, () => createType(random))
  if (random.next(2)) page.window.goonkAssetURLs = entries
  const steps = [
    () => (values[random.next(values.length)] = random.pick(amounts)),
    () => (types[7 + random.next(2)] = createType(random)),
    () => (localeSession.language = random.pick(['fr', 'en'])),
    () => {
      const image = random.pick([...container.querySelectorAll('img')])
      image?.onerror?.()
    },
    () => container.children[random.next(4)]?.remove(),
  ]
  try {
    for (let step = 0; step < 8; step++) {
      const before = [...container.children]
      random.pick(random.next(6) ? steps.slice(0, 4) : steps)()
      const shown = random.next(9) ? values : random.pick([undefined, [1, 2]])
      const options = random.pick([
        [],
        [undefined],
        [{}],
        [{ assets: entries }],
      ])
      try {
        journal.push(
          module.renderResources(container, shown, types, ...options),
        )
      } catch (error) {
        journal.push(error.name)
        container.replaceChildren()
        delete container.dataset.resourceSignature
      }
      journal.push(
        container.outerHTML.replace(/file:[^"]*?(?=h3-theme)/gu, ''),
        [...container.children].map((item) => before.indexOf(item)),
      )
    }
    return journal
  } finally {
    localeSession.language = 'en'
    page.close()
  }
}

export default function* resourcesCases() {
  for (const value of [...amounts, ...oddValues, 1e9, -1e9, 1049999, 9999.9])
    yield [
      `compact ${String(value)}`,
      inEachLanguage((module) => module.compactResource(value)),
    ]
  for (const icon of icons.filter((name) => name !== undefined))
    for (const scope of scopes)
      yield [
        `icon ${icon} ${scope}`,
        (module) => [
          module.resourceIconURL({ baseline: false, icon, scope }),
          module.resourceIconURL({ baseline: false, icon, scope }, entries),
          module.resourceIconURL({ baseline: false, icon, scope }, entries),
          module.resourceIconURL({ baseline: false, icon, scope }, [
            entries[4],
          ]),
        ],
      ]
  yield* descriptions()
  for (let seed = 1; seed <= 2500; seed++)
    yield [`rows ${seed}`, (module) => playRows(module, seed)]
}
