import { sample } from './inputs.mjs'

const kinds = ['Pikeman', 'Archer', '<b>"&\'</b>', 'Griffin']
const strength = {
  attack: 4,
  defense: 5,
  damageMin: 1,
  damageMax: 3,
  health: 10,
  speed: 6,
}
const heroFields = {
  owned: [true, true, true, true, false],
  withdrawAllowed: [undefined, true, true, false],
  portrait: [undefined, null, { x: 80, y: 60, w: 58, h: 64 }, { x: 0, y: 0 }],
}
const artifactFields = {
  icon: [0, 9, 130],
  description: [undefined, '', '{Gold} "<b>\'&'],
}

function createUnit(random) {
  const kind = random.next(4)
  return {
    id: kind,
    name: kinds[kind],
    count: random.pick([1, 1, 2, 3, 12, 40]),
    shooter: kind === 1,
    ...strength,
    speed: 4 + kind,
  }
}
const emptyStack = () => ({ id: -1, name: '', count: 0 })

function createHero(random, side, few) {
  const { next, pick } = random
  const filled = few ? 5 : pick([1, 2, 5])
  const slots = Array.from({ length: 7 }, () =>
    next(filled) ? emptyStack() : createUnit(random),
  )
  const artifact = (slot) => {
    const named = next(3)
    return {
      slot,
      id: named ? 30 + next(3) : -1,
      name: named ? pick(['Sword', '<i>Orb"']) : '',
      backpack: slot > 18,
      destinations: pick([undefined, [], [3], [3, 19], [0, 3, 19, 20]]),
      ...sample(artifactFields, random),
    }
  }
  return {
    id: 21 + side * 3,
    name: pick(['Orrin', 'Lys <Rouge>']),
    army: { needsLastStack: !!next(3), slots },
    slots: [0, 3, 17, 19, 20].slice(next(3)).map(artifact),
    ...sample(heroFields, random),
    owned: pick(heroFields.owned),
  }
}

export const createState = (random) => {
  const { next, pick } = random
  const troopsOnly = !!next(2)
  const joining = troopsOnly && !!next(2)
  return {
    mode: 'hero-exchange',
    turn: !!next(12),
    heroExchange: {
      heroes: [createHero(random, 0, joining), createHero(random, 1)],
      troopsOnly: pick([troopsOnly, troopsOnly || undefined]),
      joining,
      garrison: troopsOnly && !!next(2),
      classicOnly: !next(30),
    },
  }
}

function moveTroops({ heroes }, [side, from, target, quantity]) {
  const giver = heroes[side % 2].army.slots
  const receiver = heroes[side > 1 ? side - 2 : 1 - side].army.slots
  const item = giver[from]
  const taken = receiver[target]
  if (taken.name && taken.id !== item.id) {
    giver[from] = taken
    receiver[target] = item
    return
  }
  const rest = item.count - quantity
  receiver[target] = { ...item, count: taken.count + quantity }
  giver[from] = rest > 0 ? { ...item, count: rest } : emptyStack()
}

function moveArtifacts({ heroes }, [side, from, target]) {
  const find = (hero, slot) =>
    hero.slots.findIndex((entry) => entry.slot === slot)
  const giver = heroes[side]
  const receiver = heroes[1 - side]
  const given = giver.slots[find(giver, from)]
  const index = find(receiver, target)
  const taken = receiver.slots[index]
  receiver.slots[index] = { ...given, slot: target, backpack: taken.backpack }
  giver.slots[find(giver, from)] = {
    ...taken,
    slot: from,
    backpack: given.backpack,
  }
}

export const answers = {
  94: moveTroops,
  92: moveArtifacts,
  113({ heroes }, [hero, slot]) {
    const owner = heroes.find((entry) => entry.id === hero)
    owner.army.slots[slot] = emptyStack()
  },
}
