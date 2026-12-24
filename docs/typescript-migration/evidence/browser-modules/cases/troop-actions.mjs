import { dialogCases } from '../dialog-inputs.mjs'
import { createRandom } from '../inputs.mjs'

function createState({ next, pick }) {
  const unit = () =>
    pick([
      null,
      { id: 1, name: 'Pike & <b>', count: 1 },
      { id: 1, name: 'Pike & <b>', count: 1 },
      { id: 2, count: 5 },
      { id: 2, count: 5, canDismiss: pick([true, false, null]) },
    ])
  const army = {
    id: 4,
    name: pick(['Orrin "', undefined]),
    needsLastStack: pick([true, false, undefined]),
    slots: pick([[unit(), unit(), unit()], [unit()]]),
  }
  const troopDeployment = {
    heroId: pick([4, 4, 4, 9]),
    troops: [
      { slot: 0, maximum: next(3) },
      { slot: next(3), maximum: 2 },
    ],
    targets: pick([[], [{ available: false }], [{ available: true }]]),
  }
  return {
    mode: pick(['hero', 'hero', 'hero', 'town']),
    turn: next(8) > 0,
    heroWindow: pick([undefined, null, {}, { owned: true }, { owned: false }]),
    armies: pick([[army], [army], [army], [{ id: 4 }], [], undefined]),
    troopDeployment: pick([troopDeployment, troopDeployment, undefined, null]),
  }
}

const calm = (random) => {
  const state = createState(random)
  return { ...state, mode: 'hero', turn: true }
}

const scenario = {
  markup: '<button data-opener>Open</button><section></section>',
  create(module, { stage, command, note, random }) {
    const actions = module.createTroopActions({
      root: stage.querySelector('section'),
      command,
      onLeave: (slot) => note('leave', slot),
    })
    let state = calm(random)
    return {
      ...actions,
      refresh: (next) => {
        state = next ?? { ...state }
        actions.update(state)
      },
    }
  },
  start: (dialog, random) => [
    () => dialog.refresh(calm(random)),
    () => document.querySelector('[data-opener]').focus(),
    () => dialog.show(4, 0),
  ],
  answer: (dialog, random) => dialog.refresh(createState(random)),
  finish: (dialog) => dialog.close(),
  steps: (dialog, random) => [
    () => dialog.refresh(),
    () => dialog.refresh(),
    () => dialog.refresh(createState(random)),
    () => dialog.refresh(calm(random)),
    () => dialog.show(4, random.next(3)),
    () => dialog.show(4, random.next(3)),
    () => random.next(4) || dialog.close(),
    () => random.next(4) || document.querySelector('[data-opener]')?.remove(),
  ],
}

export default function* troopActionCases() {
  const random = createRandom(7)
  for (let index = 0; index < 600; index++) {
    const state = createState(random)
    const slot = random.next(4)
    yield [
      `capabilities ${index}`,
      (module) =>
        [4, 9].map((army) => {
          const result = module.troopActionCapabilities(state, army, slot)
          return [result.army, result.unit, !!result.dismiss, result.leave]
        }),
    ]
  }
  yield* dialogCases(300, scenario)()
}
