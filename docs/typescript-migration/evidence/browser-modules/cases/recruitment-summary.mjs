import { combinations, createRandom, inEachLanguage } from '../inputs.mjs'

const costs = [
  [0, 0, 0, 0, 0, 0, 1250],
  [2, 0, 0, 0, 1, 0, 1500],
  [0, 0, 0, 0, 0, 0, 0],
  [1, 2, 3, 4, 5, 6, 7],
  [0, 0, 0, 0, 0, 0, 12500, 3],
  [0, -1, 0.5, 0, 0, 0, 999999, 0, 4],
  [1, 2, 3, 4, 5, 6],
  ['2', 0, 0, 0, 0, 0, '300'],
  '1234567',
  { length: 7 },
  [],
  undefined,
  null,
]
const metadata = [
  undefined,
  null,
  [{}, {}, {}, {}, {}, {}, { icon: 'gold.png' }, { name: 'HP <stone> & "1"' }],
  [...Array(7), { key: 'myth"ril', name: "Miner's PV", icon: 'a.png' }],
]
const assets = [
  undefined,
  [],
  [{ path: 'x/Sprites/a.png', url: 'blob:a"<b>&c' }, { path: 'y' }],
]
const amounts = [undefined, null, 0, 1, 3, -2, 1200, NaN]
const units = [undefined, null, {}]
for (const cost of costs)
  for (const count of [undefined, 0, 4, -1]) units.push({ cost, count })

const holdings = [
  undefined,
  null,
  [],
  [0, 0, 0, 0, 0, 0, 500],
  [9, 9, 9, 9, 9, 9, 9999999, 9, 9],
]
const states = combinations({
  recruitUnit: units,
  recruitMaximum: [undefined, 0, 2, -1],
  recruitAmount: amounts,
})

const inWindow = (assetList, action) => (module) => {
  const previous = globalThis.window
  globalThis.window = { goonkAssetURLs: assetList }
  try {
    return action(module)
  } finally {
    if (previous === undefined) delete globalThis.window
    else globalThis.window = previous
  }
}

const withoutFolder = (markup) =>
  markup.replaceAll(/file:[^"]*\/web\//g, 'web/')

function summaries(state, assetList) {
  const describe = inEachLanguage((module) => [
    module.recruitmentSummary(state),
    module.recruitmentSummaryMarkup(state),
    module.recruitmentSummaryMarkup(state, undefined, assetList),
    ...['fr', 'en', 'de'].flatMap((language) => [
      module.recruitmentSummary(state, language),
      module.recruitmentSummary(state, language, { compact: true }),
      module.recruitmentSummaryMarkup(state, language, assetList),
    ]),
  ])
  const plain = (module) => describe(module).flat().map(withoutFolder)
  return (module) => [plain(module), inWindow(assetList, plain)(module)]
}

export default function* recruitmentSummaryCases() {
  const { pick } = createRandom(71)
  yield ['no state', (module) => module.recruitmentSummary()]
  yield ['no state markup', (module) => module.recruitmentSummaryMarkup()]
  let turn = 0
  for (const state of states)
    for (let round = 0; round < 2; round++) {
      const complete = {
        ...state,
        resourceTypes: pick(metadata),
        resources: pick(holdings),
      }
      yield [
        `${turn++} ${JSON.stringify(complete)}`,
        summaries(complete, pick(assets)),
      ]
    }
}
