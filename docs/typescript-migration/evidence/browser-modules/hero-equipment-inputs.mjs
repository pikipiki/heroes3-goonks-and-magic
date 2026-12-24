import { sample } from './inputs.mjs'

const texts = [undefined, null, '', 'Orrin', '{Gold} "<b>\'&']
const kinds = ['Pikeman', 'Archer', '<b>"&\'</b>']
const statFields = {
  attack: [undefined, 4],
  defense: [undefined, 5],
  damageMin: [1],
  damageMax: [1, 3],
  health: [10],
  speed: [6, undefined],
  shooter: [true, false, undefined],
}

export function createSlots(random, filled = 3) {
  const { next, pick } = random
  const unit = () => {
    const kind = next(3)
    const count = pick([1, 1, 2, 3, 12, 40])
    return { id: kind, name: kinds[kind], count, ...sample(statFields, random) }
  }
  return Array.from({ length: pick([7, 7, 7, 3]) }, () =>
    next(filled) ? unit() : pick([null, undefined]),
  )
}

const artifactFields = {
  icon: [0, 9, 130, undefined],
  description: texts,
  allowed: [true, true, false, undefined],
  locked: [true, false, false, undefined],
  movable: [true, true, undefined, false],
  canAssemble: [true, false],
  canDisassemble: [true, false, false],
}
const artifact = (slot, random) => ({
  slot,
  name: random.pick([undefined, '', 'Sword', 'Sword', 'Ring', '<i>Orb"']),
  ...sample(artifactFields, random),
})
const range = (from, last) =>
  Array.from({ length: last - from + 1 }, (unused, index) => from + index)

const effectFields = {
  kind: [4, 65, 65, 4, 7],
  delta: [0, 5, -5, 1.5],
  remainingDays: [0, 1, 3, 3, null],
  permanent: [undefined, false, false, true],
}
const progressionFields = {
  family: ['Archers', '<i>'],
  warMachines: [true, false, undefined],
  attackDefense: [1, 2],
  damage: [3],
  healthPercent: [5],
}
const sets = ['sprite', 'dragon'].map((key) => [
  { key, equipped: 1, pieces: [] },
])

function skills(random) {
  const { next, pick } = random
  const skill = () => ({
    name: pick(['Logistics', '<b>']),
    mastery: pick(texts),
    icon: pick([1, undefined, 2.5]),
    description: pick(texts),
    espionage: pick([undefined, true]),
  })
  return pick([undefined, [], [skill()], [skill(), skill()], [skill()]])?.slice(
    0,
    1 + next(2),
  )
}

const henchmanFields = {
  revision: [1, 1, 2],
  canEquipHeldBanner: [true, false],
  bannerEnabled: [true, false],
  bannerStyle: [-1, 2],
  canEquipBanner: [true, false],
  canReturnBanner: [true],
  alive: [true, false],
  canResurrect: [true],
}

function henchman(random) {
  const { pick } = random
  return pick([
    undefined,
    ...Array(2).fill({
      ...sample(henchmanFields, random),
      unit: pick([undefined, { id: 1, name: 'Pikeman' }]),
      candidates: [
        { id: 1, slot: 0, name: 'Pikeman', available: true },
        { id: 2, slot: 1, name: 'Archer', available: false },
      ],
    }),
  ])
}

const heroFields = {
  name: [...texts, 'Orrin'],
  className: texts,
  level: [undefined, 1, 12],
  owned: [undefined, true, true, true, false],
  mana: [undefined, 0, 12],
  manaLimit: [undefined, 30],
  manaIcon: [undefined, 3],
  experience: [undefined, 0, 12000],
  experienceIcon: [undefined, 4],
  primaryIcons: [undefined, [], [1, 2, 3, 4]],
  primarySkills: [undefined, [], [1, 0, 3, 4]],
  picked: [undefined, null, null, { name: 'Sword' }, { name: undefined }],
  caveEffects: texts,
  morale: [undefined, { icon: 3, value: 1 }],
  luck: [undefined, null, { icon: undefined, value: -1 }],
  canRebalanceSourceArtifacts: [true, false],
  commanderIcon: [undefined, null, 5, 5],
  portrait: [undefined, null, { x: 80, y: 60, w: 58, h: 64 }, { x: 0, y: 0 }],
}

function createHero(random) {
  const { next, pick } = random
  const machine = (artifactId, name) => ({
    name,
    level: 1,
    count: 1,
    artifact: artifactId,
    active: !!next(2),
    discard: artifactId,
  })
  return {
    id: pick([5, 5, 5, 6]),
    slots: range(0, 18).map((slot) => artifact(slot, random)),
    backpack: range(19, 19 + next(4)).map((slot) => artifact(slot, random)),
    ...sample(heroFields, random),
    skills: skills(random),
    specialty: pick([
      undefined,
      null,
      { name: '' },
      {
        name: 'Archery <1>',
        icon: 3,
        description: pick(texts),
        sourceProgression: pick([undefined, sample(progressionFields, random)]),
      },
    ]),
    campaignEffects: pick([
      undefined,
      'none',
      [],
      range(1, 3).map(() => sample(effectFields, random)),
    ]),
    warMachines: pick([
      undefined,
      [],
      [machine(4, 'Ballista'), machine(5, 'Tent')],
    ]),
    artifactSets: pick([undefined, [], ...sets]),
    henchman: henchman(random),
  }
}

export function createState(random) {
  const { next, pick } = random
  const heroWindow = pick([createHero(random), createHero(random), null])
  const other = { id: 9, name: 'Garrison', slots: createSlots(random) }
  const own = {
    id: pick([5, 5, 5, 6]),
    name: pick(['Orrin', 'Orrin', 'Other']),
    slots: pick([undefined, ...Array(9).fill(createSlots(random))]),
  }
  if (heroWindow && !next(6)) delete heroWindow.id
  return {
    mode: 'hero',
    turn: !!next(6),
    heroWindow,
    armies: pick([undefined, [], [own], [other, own], [own, other], [own]]),
    troopEquipment: pick([undefined, undefined, { heroId: 5, troops: [] }]),
    troopDeployment: pick([undefined, undefined, { heroId: 5, troops: [] }]),
  }
}

export const slotFields = {
  selected: [undefined, true, false],
  target: [undefined, true, false],
  disabled: [undefined, true, false],
  extraClass: [undefined, '', 'extra'],
  attrs: [undefined, 'data-x="1"'],
  ariaLabel: [undefined, '', 'Troop'],
  portrait: [undefined, (unit) => `<i>${unit.id}</i>`],
  fr: [undefined, true, false],
}
