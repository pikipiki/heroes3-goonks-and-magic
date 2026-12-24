import { creatureCombatProfiles } from '../../../../web/creature-combat-profiles-data.mjs'
import { oddValues, sample } from './inputs.mjs'

export const profileKeys = Object.keys(creatureCombatProfiles)
export const bonusTypes =
  'SHOOTER FLYING BLOCKS_RETALIATION ATTACKS_ALL_ADJACENT MIND_IMMUNITY CHARGE_IMMUNITY NO_MELEE_PENALTY ADDITIONAL_ATTACK CREATURE_SPELL_POWER SPECIFIC_SPELL_POWER SPELL_AFTER_ATTACK SPELLCASTER CASTS GENERAL_DAMAGE_PREMY PERCENTAGE_DAMAGE_BOOST GENERAL_DAMAGE_REDUCTION ENEMY_DEFENCE_REDUCTION UNDEAD NON_LIVING NO_MORALE KING SIEGE_WEAPON PRIMARY_SKILL STACK_HEALTH STACKS_SPEED CREATURE_DAMAGE SHOTS LIVING CREATURE_GROWTH CREATURE_GROWTH_PERCENT OTHER'.split(
    ' ',
  )
const spells = [
  'spell.magicArrow',
  'core:lightningBolt',
  'spell.fireball',
  'thunderbolt',
  'spell.slow',
]
const bonusFields = {
  val: [1, 2, 3, 10, 25, 50, 150, -10, undefined, 'x', '4', 2.5],
  subtype: [
    ...spells,
    'damageTypeAll',
    'damageTypeMelee',
    'damageTypeRanged',
    undefined,
    undefined,
    0,
    1,
    -1,
    '',
  ],
  addInfo: [
    undefined,
    null,
    3,
    '21',
    {},
    { 0: 2, 1: 1 },
    [1, 0],
    [2, 1, 4],
    [3, 2],
    [0, 0, 1],
    [9, 5],
  ],
  effectRange: [
    undefined,
    undefined,
    'NO_LIMIT',
    'ONLY_MELEE_FIGHT',
    'ONLY_DISTANCE_FIGHT',
    'OTHER',
  ],
  valueType: [undefined, undefined, 'BASE_NUMBER', 'PERCENT_TO_BASE'],
}
const stats = [...oddValues, 7, 20, 55]
const wildFields = {
  count: stats,
  attack: stats,
  defense: stats,
  damageMin: stats,
  damageMax: stats,
  health: stats,
  currentHealth: stats,
  speed: stats,
  morale: stats,
  shots: stats,
  remainingShots: stats,
  remainingCasts: stats,
  experienceRank: stats,
  physicalDamageBonus: stats,
  rangedDamageBonus: stats,
  meleeDamageBonus: stats,
}
const flags = [undefined, undefined, true, false, 1]
const nativeFlagFields = {
  shooter: flags,
  flying: flags,
  blocksRetaliation: flags,
  attacksAllAdjacent: flags,
  mindImmune: flags,
  chargeImmune: flags,
  undead: flags,
  nonLiving: flags,
  noMorale: flags,
}

export function drawBonus(random, type = random.pick(bonusTypes)) {
  return {
    ...sample(bonusFields, random),
    type,
    ...(random.next(8) ? {} : { limiters: ['x'] }),
    ...(random.next(8) ? {} : { propagator: 'ARMY' }),
  }
}

const strikeSpell = (random) => ({
  type: 'SPELL_AFTER_ATTACK',
  val: random.pick([20, 40, 90, 150]),
  subtype: random.pick(spells),
  addInfo: [random.next(5), random.next(3), random.next(3) - 1],
})
const casting = (random) => [
  { type: 'SPELLCASTER', val: random.next(5), subtype: random.pick(spells) },
  { type: 'CASTS', val: random.next(5) },
  { type: 'CREATURE_SPELL_POWER', val: 25 * random.next(20) },
]

function drawTraits(random) {
  const list = (limit) =>
    Array.from({ length: random.next(limit) }, () => drawBonus(random))
  const abilities = random.pick([
    () => random.pick([undefined, null]),
    () => list(8),
    () => list(8),
    () => [...list(3), strikeSpell(random), strikeSpell(random)],
    () => [...list(3), strikeSpell(random), ...casting(random)],
    () => ({ first: drawBonus(random), second: null }),
  ])()
  return {
    abilities,
    ...sample(
      {
        meleeAttacks: [undefined, undefined, 2, 0, 'x'],
        rangedAttacks: [undefined, undefined, 2, 3],
      },
      random,
    ),
  }
}

export function drawCreature(random, order = 0) {
  const usual = () => 1 + random.next(60)
  const damageMin = usual()
  return {
    id: random.next(30),
    slot: order,
    key: random.pick(profileKeys),
    name: `Troupe ${random.next(30)}`,
    count: usual(),
    attack: usual(),
    defense: usual(),
    damageMin,
    damageMax: damageMin + random.next(12),
    health: usual() * 4,
    speed: 3 + random.next(14),
    morale: random.next(9) - 4,
    ...(random.next(3) ? {} : { shots: random.next(25) }),
    ...(random.next(3) ? {} : { remainingShots: random.next(6) }),
    ...(random.next(3) ? {} : { remainingCasts: random.next(5) }),
    ...(random.next(3) ? {} : { currentHealth: usual() }),
    ...(random.next(4)
      ? {}
      : { nativeFlags: sample(nativeFlagFields, random) }),
    ...(random.next(2) ? {} : { combatTraits: drawTraits(random) }),
    ...(random.next(4) ? {} : sample(wildFields, random)),
    ...(random.next(9)
      ? {}
      : sample(
          {
            id: [undefined, 'unit', 3],
            slot: [undefined, null],
            key: [undefined, '', 'ARCHER', 'pikeman', 'constructor'],
            name: ['', null, undefined],
            shooter: flags,
            nativeFlags: [null],
            combatTraits: [null],
          },
          random,
        )),
  }
}
