import { flag, integer, request, text } from './native-match-messages.mjs'

const orderTypes = {
  move: 182,
  arrangeStacks: 183,
  upgrade: 188,
  garrison: 189,
  exchangeArtifact: 190,
  trade: 193,
  hire: 195,
  answer: 197,
  battle: 198,
  ready: 260,
}
const none = -1
const noTarget = -1000
const heroOffset = 1

export const offers = { resource: 0, second: 1, third: 2 }
export const markets = {
  resources: 0,
  players: 1,
  creatures: 2,
  artifactExperience: 5,
  creatureExperience: 6,
}

const variants = (alternative, values) => [
  integer(values.length),
  ...values.flatMap((value) => [integer(alternative), integer(value)]),
]

const place = ([holder, slot, creature]) => [
  integer(holder),
  integer(slot),
  flag(creature !== undefined),
  ...(creature === undefined ? [] : [integer(creature)]),
]

export const orders = {
  ready: () => request(orderTypes.ready),
  move: (hero, [column, row]) =>
    request(
      orderTypes.move,
      ...[1, column + heroOffset, row, 0, hero].map(integer),
      flag(false),
    ),
  answer: (dialog, choice) =>
    request(
      orderTypes.answer,
      integer(dialog),
      flag(choice !== undefined),
      ...(choice === undefined ? [] : [integer(choice)]),
    ),
  garrison: (town) => request(orderTypes.garrison, integer(town)),
  moveArtifact: (source, target) =>
    request(orderTypes.exchangeArtifact, ...place(source), ...place(target)),
  arrange: (what, [source, from], [target, into], amount = 0) =>
    request(
      orderTypes.arrangeStacks,
      ...[what, from, into, source, target, amount].map(integer),
    ),
  upgrade: (army, slot, creature) =>
    request(orderTypes.upgrade, integer(slot), integer(army), text(creature)),
  hire: (hero, place) => (seat) =>
    request(
      orderTypes.hire,
      text(hero),
      text(''),
      integer(place),
      integer(seat.player),
    )(seat),
  trade: ({ market, hero = none, mode, sold, bought = [], amounts = [] }) =>
    request(
      orderTypes.trade,
      ...[market, hero, mode].map(integer),
      ...variants(...sold),
      ...(bought.length > 0 ? variants(...bought) : [integer(0)]),
      integer(amounts.length),
      ...amounts.map(integer),
    ),
  battle: ({ battle, side, unit, action, spell = '', targets = [] }) =>
    request(
      orderTypes.battle,
      ...[side, unit, action].map(integer),
      text(spell),
      integer(targets.length),
      ...targets.flatMap(([aimed = noTarget, hex]) => [
        integer(aimed),
        integer(hex),
      ]),
      integer(battle),
    ),
}
