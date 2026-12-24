import { dialogCases } from '../dialog-inputs.mjs'
import { atlasGlobals } from '../progression-inputs.mjs'

const effects = [
  undefined,
  null,
  { role: 1, stats: [{ key: 'attack', amount: 2 }] },
  { role: 2, growth: ['attack', 'health'] },
]

function createChoices({ next, pick }, families) {
  const selected = next(5)
  return Array.from({ length: next(4) + 1 }, (_, index) => ({
    label: pick([`Family\nChoice ${index} & <b>`, `Choice ${index}`]),
    ...(families && {
      familyId: 10 + (index % 2),
      familyName: `Goonk ${index % 2} & <b>`,
    }),
    icon: pick([undefined, null, 3, 4, 5, 8]),
    career: families ? undefined : pick(effects),
    selected: index === selected,
    selectable: next(5) > 0,
  }))
}

const createPresentation = (random) => {
  const { next, pick } = random
  return {
    queryId: next(3),
    progression: pick([
      'commander-career',
      'commander-career',
      'magic-goonk',
      'magic-goonk',
      'shrine',
      '',
    ]),
    title: pick([undefined, 'Title & <b>']),
    visitedObject: pick([undefined, 'Shrine & <b>']),
    lines: pick([undefined, [], ['{Rule}', 'or', '5 gold']]),
    choices: createChoices(random, next(2) === 0),
  }
}

const createState = (random) => ({
  mode: random.next(9) ? 'dialog' : 'town',
  windowToken: random.pick([undefined, 1, 1, 1, 2]),
  dialogPresentation: random.next(9)
    ? createPresentation(random)
    : random.pick([undefined, null]),
})

function selecting(state, index) {
  const { dialogPresentation } = state
  if (!dialogPresentation?.choices) return state
  const choices = dialogPresentation.choices.map((choice, position) => ({
    ...choice,
    selected: position === index,
  }))
  return { ...state, dialogPresentation: { ...dialogPresentation, choices } }
}

const scenario = {
  markup: '<button data-opener>Open</button><section></section>',
  globals: atlasGlobals,
  create(module, { stage, command, note, random }) {
    const choices = module.createProgressionChoices({
      root: stage.querySelector('section'),
      command,
    })
    let state = createState(random)
    return {
      paint: () => note('paint', choices.paint()),
      paintAll: () => module.paintProgressionArtifacts(stage),
      refresh: (next) => {
        state = next ?? { ...state }
        note('update', choices.update(state))
      },
      confirm: (index) => {
        state = selecting(state, index)
        note('update', choices.update(state))
      },
    }
  },
  start: (dialog, random) => [
    () => dialog.refresh(createState(random)),
    () => dialog.paint(),
  ],
  answer(dialog, random, [action, index]) {
    if (action === 98) dialog.confirm(index)
  },
  finish: (dialog) => dialog.refresh({ mode: 'map' }),
  steps: (dialog, random) => [
    () => dialog.refresh(),
    () => dialog.refresh(createState(random)),
    () => dialog.refresh(createState(random)),
    () => dialog.confirm(random.next(4)),
    () => dialog.confirm(random.next(4)),
    () => dialog.paint(),
    () => dialog.paintAll(),
  ],
}

export default dialogCases(400, scenario)
