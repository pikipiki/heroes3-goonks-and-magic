const pairs = [
  [0, 1],
  [2, 3],
  [4, 5],
  [1, 4],
  [2, 9],
]

export function createCommanderTree({ next, pick }) {
  const skills = [0, 1, 2, 3, 4, 5, 7].map((order) => ({
    id: order,
    name: `Skill ${order} & <b>`,
    rank: next(6),
    selectable: next(3) === 0,
  }))
  const abilities = pairs.map((requires, index) => ({
    id: pick([20, 30]) + index,
    name: pick([undefined, '', 'Ability & <b>']),
    description: pick([
      undefined,
      '',
      'Only line & <b>',
      '{Title}\nFirst\n\nSecond',
    ]),
    requires,
    learned: next(3) === 0,
    selectable: next(3) === 0,
  }))
  return {
    skills: pick([skills, skills, skills.slice(0, 3)]),
    abilities: pick([abilities, abilities, []]),
    maxRank: 5,
    masterRank: pick([3, 5]),
    selectedSkill: pick([undefined, null, 2, 20, 31]),
  }
}

const kinds = [
  'message',
  'message',
  undefined,
  'commander',
  'commander',
  'commander-level-up',
  'commander-level-up',
  'source-campaign',
  'source-campaign',
  'source-campaign',
  'high-score',
  'high-score',
  'henchman-offer',
  'henchman-choice',
  'henchman-resurrection',
  'shipyard',
]
const rects = [
  undefined,
  { x: 10, y: 20, w: 30, h: 40 },
  { x: 100, y: 5, w: 200, h: 90 },
  { x: 1, y: 2, w: 0, h: 5 },
]
const lines = [
  undefined,
  [],
  ['{Heading}\nBody of the message', 'or', 'Second {line}'],
  ['Hello', 'Hello', '', 'or', 12],
  ['Not a {heading}\n here'],
]
const unit = {
  name: 'Paladin {royal}',
  speed: 9,
  attack: 12,
  defense: 10,
  damageMin: 3,
  damageMax: 8,
  health: 120,
  previewKey: 'paladin',
}

function createChoices({ next, pick }) {
  const selected = next(5)
  return Array.from({ length: 1 + next(4) }, (_item, index) => ({
    label: pick([
      `Choice {${index}}`,
      `A long label that needs more than thirty five letters ${index}`,
      '',
      undefined,
    ]),
    description: pick([undefined, '', `Description {${index}} & <b>`]),
    skillId: pick([undefined, index]),
    selectable: next(3) > 0,
    inspectable: next(2) === 0,
    selected: index === selected,
    rect: pick(rects) ?? rects[1],
  }))
}

const createScript = ({ next, pick }, queryId) => ({
  queryId,
  kind: pick(['extended', 'pictures', 'checklist', 'bitmap', 'message']),
  canCancel: next(2) === 0,
  multiple: next(3) === 0,
  selection: pick([undefined, 1, 2]),
  inputLabel: pick([undefined, 'Your {name}']),
  choiceLabel: pick([undefined, 'Choose {one}']),
  choices: [
    { value: 1, label: 'First' },
    { value: 2, label: 'Second', hint: 'More' },
  ].slice(next(2)),
  pictures: pick([undefined, [{ rect: rects[1], label: 'Picture' }]]),
})

function createPresentation(random, kind) {
  const { next, pick } = random
  const queryId = next(4)
  const commander = ['commander', 'commander-level-up'].includes(kind)
  const scripted = kind === 'source-campaign' && next(2)
  const progression = next(25) ? undefined : 'shrine'
  return {
    queryId,
    title: pick(['Game message', 'Game message', 'Notice & <b>']),
    lines: pick(lines),
    choices:
      progression || next(4) ? createChoices(random) : pick([undefined, []]),
    cancel: next(2) === 0,
    confirmDisabled: next(2) === 0,
    visitedObject: pick([undefined, undefined, 'Shrine & <b>']),
    unit: commander && next(3) ? unit : undefined,
    commanderTree:
      commander && next(3) ? createCommanderTree(random) : undefined,
    scriptDialog: scripted ? createScript(random, queryId) : undefined,
    artifactGrantPhase:
      !commander && next(5) === 0 ? pick(['summary', 'assembly']) : undefined,
    progression,
  }
}

const createScore = ({ next, pick }) => ({
  name: pick(['Goonk Valley', undefined]),
  playerName: pick(['Franky', undefined]),
  queryId: next(4),
  won: next(2) === 0,
  campaign: next(3) === 0,
  unranked: next(3) === 0,
  completedScenarios: 2,
  days: 45,
  score: 120,
})

export function createDialogState(random) {
  const { next, pick } = random
  const dialogKind = pick(kinds)
  return {
    mode: 'dialog',
    dialogKind,
    windowToken: next(3),
    rect: pick(rects),
    highScore: createScore(random),
    previewUnits: pick([undefined, [], [unit], [unit]]),
    dialogPresentation: createPresentation(random, dialogKind),
  }
}

export function changeDialog(state, random) {
  const { next, pick } = random
  const { dialogPresentation: shown } = state
  if (!shown) return { ...state }
  const change = pick([
    { lines: pick(lines) },
    { choices: createChoices(random) },
    { cancel: !shown.cancel },
    { queryId: next(4) },
    { title: 'Changed' },
  ])
  return { ...state, dialogPresentation: { ...shown, ...change } }
}

const transparent = [
  () => 0,
  (index) => (index % 4 === 3 && index % 28 > 7 ? 200 : 0),
  (index) => (index === 4 * 9 + 3 ? 33 : 32),
]

export function createPicture({ pick }, name) {
  const alpha = pick(transparent)
  return {
    name,
    width: 6,
    height: 5,
    getContext: () => ({
      getImageData: (left, top, width, height) => ({
        data: Array.from({ length: width * height * 4 }, (_item, index) =>
          alpha(index),
        ),
      }),
    }),
  }
}
