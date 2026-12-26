import { dialogCases } from '../dialog-inputs.mjs'

const amounts = [0, 5, 20, 1000, 25000, 4000000]

function createState(random) {
  const { next, pick } = random
  const quotes = [
    [0, 6, 2, 25],
    [6, 0, 1000, 1],
    [6, 7, 1000, 1],
    [7, 6, 1, 2500],
    [0, 7, 2147483647, 1],
    [7, 0, 0, 3],
  ]
  return {
    mode: next(8) ? 'market' : 'map',
    turn: next(6) > 0,
    resources: Array.from({ length: 8 }, () => pick(amounts)),
    resourceTypes: pick([
      undefined,
      Array.from({ length: 8 }, (_, id) => ({
        id,
        key: id === 7 ? 'mithril' : undefined,
        name: id === 7 ? 'Mithril & <b>' : undefined,
        icon: id === 7 ? pick(['mithril.png', undefined]) : undefined,
        scope: 'mod',
      })),
    ]),
    marketQuotes: pick([quotes, quotes, quotes, [], undefined]),
    loanBank: pick([
      undefined,
      null,
      { loan: null, offers: [{ resource: 0, limit: 100 }] },
      { loan: { resource: 6, balance: 9 }, offers: [] },
    ]),
  }
}

const calm = (random) => ({
  ...createState(random),
  mode: 'market',
  turn: true,
  resources: [20, 0, 10, 0, 0, 0, 25000, 3],
  marketQuotes: [
    [0, 6, 2, 25],
    [6, 0, 1000, 1],
  ],
})

const clickIn = (selector) => () => document.querySelector(selector)?.click()

const scenario = {
  markup: '<section><div class="mobile-play"></div></section>',
  globals: ({ pick }) => {
    window.goonkAssetURLs = pick([
      undefined,
      [{ path: 'mod/mithril.png', url: 'https://goonk.test/mithril.png' }],
    ])
    return {}
  },
  create(module, { stage, command, note, random }) {
    const root = stage.querySelector('section')
    const market = module.createMarketplace({
      root,
      command,
      refresh: () => note('refresh'),
    })
    let state = calm(random)
    const refresh = (next) => {
      state = next ?? { ...state }
      market.update(state)
    }
    return {
      refresh,
      settle([, give, receive, lots, price, amount]) {
        const resources = [...state.resources]
        resources[give] -= lots * price
        resources[receive] += lots * amount
        refresh({ ...state, resources })
      },
      showMobile: market.showMobile,
      report: () =>
        note('state', market.active, market.classic, root.childElementCount),
    }
  },
  start: (dialog, random) => [
    () => dialog.refresh(calm(random)),
    clickIn('[data-side=give] [data-resource-id="0"]'),
    clickIn('[data-side=receive] [data-resource-id="6"]'),
  ],
  answer(dialog, random, order) {
    if (order[0] === 73 && random.next(2)) dialog.settle(order)
  },
  finish: (dialog) => dialog.refresh({ mode: 'map' }),
  steps: (dialog, random) => [
    () => dialog.refresh(),
    () => dialog.refresh(createState(random)),
    () => dialog.refresh(calm(random)),
    () => dialog.showMobile(),
    () => dialog.report(),
    clickIn('[data-side=give] [data-resource-id="0"]'),
    clickIn('[data-side=receive] [data-resource-id="6"]'),
    clickIn('[data-side=give] [data-resource-id="6"]'),
    clickIn('[data-side=receive] [data-resource-id="0"]'),
    clickIn('[data-market=trade]:not(:disabled)'),
    clickIn('[data-market=trade]:not(:disabled)'),
    clickIn('[data-market=plus]:not(:disabled)'),
    clickIn('[data-market=plus]:not(:disabled)'),
    clickIn('[data-market=max]:not(:disabled)'),
    clickIn('[data-market=loan-bank]'),
    clickIn('[data-market=loan-back]'),
  ],
}

export default dialogCases(300, scenario)
