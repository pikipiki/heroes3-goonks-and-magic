import { sample } from './inputs.mjs'

const places = [
  [100, 100],
  [144, 100],
  [300, 200],
  [115, 100],
]
const offsets = [
  [0, 0],
  [0, 0],
  [15, 0],
  [16, 0],
  [-16, 0],
  [0, 15.9],
  [9, 14],
  [11.2, 11.5],
]
const flags = [true, true, false, undefined, null, 0, 1, '', 'yes']
const labels = ['Cast Bless', 'Heal', 'Attack', 'Shoot', '', null, undefined]
const amounts = [0, 1, 7, 250, -3, 2.5, NaN, undefined, null, '7']
const phaseFields = {
  mode: ['battle', 'battle', 'battle', 'map'],
  round: [0, 1, 1, 2, 3, null, -1],
  canAct: [true, true, false, 1],
  manualControl: [true, true, false, null],
  autoCombat: [true, false, false, 1],
  canAutoCombat: [true, true, false, 1],
  canQueueAutoCombat: [true, false, 1],
  tacticsMode: [true, false, false, 1],
  canEndTactics: flags,
  canUseMagic: [true, false, null],
  canRetreat: [true, false, 1],
  spellTargeting: [true, true, false, 1],
}

export const drawPhase = (random) => sample(phaseFields, random)

export function drawPoint(random) {
  if (random.next(12) === 0) return random.pick([undefined, null])
  const [placeX, placeY] = random.pick(places)
  const [offsetX, offsetY] = random.pick(offsets)
  return { x: placeX + offsetX, y: placeY + offsetY }
}

function drawPlace(random) {
  const [placeX, placeY] = random.pick(places)
  return { x: placeX, y: placeY }
}

function drawCell(random, hex) {
  return {
    ...drawPlace(random),
    hex,
    ...sample(
      { spellTarget: [true, true, false, 1], actionLabel: labels },
      random,
    ),
  }
}

const unitFields = {
  stackId: [0, 1, 2, 3, -1, '1', 2.5, null],
  name: ['Archer', '<b>"Elf" & \'co\'</b>', '', null, 'Épée', 12],
  count: amounts,
  enemy: flags,
  health: amounts,
  currentHealth: amounts,
  maximumHealth: amounts,
}

export function drawBattle(random) {
  const list = (make, limit) =>
    random.next(8)
      ? Array.from({ length: random.next(limit) }, (_item, index) =>
          make(random, index),
        )
      : random.pick([undefined, null])
  const unit = () => ({ ...drawPlace(random), ...sample(unitFields, random) })
  return {
    ...drawPhase(random),
    ...(random.next(2) ? { spellTargeting: false } : {}),
    battleCells: list(drawCell, 6),
    battleUnits: list(unit, 6),
    ...sample(
      {
        selectedSpell: ['Bless', '', null, 'Éclair'],
        creatureCanCast: [true, true, false, 1],
        creatureSpellName: ['Stone Skin', 'Genie', '', null],
      },
      random,
    ),
  }
}
