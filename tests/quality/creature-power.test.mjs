import {describe, expect, it} from 'vitest';
import {
  attackDefenseFactor,
  creatureCombatTraits,
  moraleActionFactor,
  scoreCreatureStack,
} from '../../web/creature-power.mjs';

describe('creatureCombatTraits, attackDefenseFactor, and moraleActionFactor', () => {
  it('extracts traits from native overrides, profiles, and bonuses while clamping attack/defense and morale', () => {
    expect(attackDefenseFactor(100, 0)).toBeGreaterThan(1);
    expect(attackDefenseFactor(0, 100)).toBeLessThan(1);
    expect(moraleActionFactor(2)).toBeGreaterThan(1);
    expect(moraleActionFactor(-2)).toBeLessThan(1);
    expect(moraleActionFactor(0)).toBe(1);
    expect(moraleActionFactor('invalid')).toBe(1);

    const basic = creatureCombatTraits({});

    expect(basic.flags.shooter).toBe(false);
    expect(basic.moraleEnabled).toBe(true);
    expect(basic.meleeAttacks).toBe(1);

    const custom = creatureCombatTraits({
      key: 'pikeman',
      shots: 6,
      nativeFlags: {flying: true, undead: true, nonLiving: false, noMorale: false},
      combatTraits: {
        meleeAttacks: 2,
        rangedAttacks: 1,
        abilities: {
          extra: {type: 'ADDITIONAL_ATTACK', val: 1, effectRange: 'ONLY_MELEE_FIGHT'},
          conditionalLimiter: {type: 'SHOOTER', limiters: ['x']},
          unsupported: {type: 'UNKNOWN_CUSTOM_TYPE', val: 1},
          empty: null,
        },
      },
    });

    expect(custom.flags.flying).toBe(true);
    expect(custom.flags.shooter).toBe(true);
    expect(custom.undead).toBe(true);
    expect(custom.moraleEnabled).toBe(false);
    expect(custom.conditional).toBe(true);
    expect(custom.sum('ADDITIONAL_ATTACK')).toBe(1);
    expect(custom.sum('ADDITIONAL_ATTACK', true)).toBe(0);
    expect(custom.sum('ADDITIONAL_ATTACK', false, 'none')).toBe(0);
  });
});

describe('scoreCreatureStack', () => {
  it('handles empty stacks, ranged/melee damage modifiers, spell-after-attack, and spellcaster replacement', () => {
    expect(scoreCreatureStack(null).total).toBe(0);
    expect(scoreCreatureStack({name: 'Empty', count: 0}).total).toBe(0);

    const shooter = scoreCreatureStack({
      name: 'Ranger',
      count: 10,
      attack: 12,
      defense: 8,
      damageMin: 4,
      damageMax: 6,
      health: 20,
      currentHealth: 15,
      speed: 9,
      morale: 1,
      shooter: true,
      shots: 2,
      experienceRank: 2,
      combatTraits: {
        abilities: [
          {type: 'SHOOTER'},
          {type: 'BLOCKS_RETALIATION'},
          {type: 'ATTACKS_ALL_ADJACENT'},
          {type: 'ADDITIONAL_ATTACK', val: 1, effectRange: 'ONLY_DISTANCE_FIGHT'},
          {type: 'PERCENTAGE_DAMAGE_BOOST', val: 20, subtype: 1, effectRange: 'NO_LIMIT'},
          {type: 'GENERAL_DAMAGE_REDUCTION', val: 10, subtype: -1},
          {type: 'ENEMY_DEFENCE_REDUCTION', val: 50},
          {type: 'CREATURE_SPELL_POWER', val: 100},
          {type: 'SPELL_AFTER_ATTACK', subtype: 'core:lightningBolt', val: 30, addInfo: [2, 1, 0]},
          {type: 'SPELL_AFTER_ATTACK', subtype: 'core:lightningBolt', val: 40, addInfo: [3, 1, 0]},
          {type: 'SPELL_AFTER_ATTACK', subtype: 'core:slow', val: 50, addInfo: [1, 0]},
          {type: 'SPELL_AFTER_ATTACK', subtype: 'core:lightningBolt', val: 20, addInfo: [1, 2]},
        ],
      },
    });

    expect(shooter.total).toBeGreaterThan(0);
    expect(shooter.magicRoundDamage).toBeGreaterThan(0);
    expect(shooter.tags).toEqual(expect.arrayContaining(['shooter', 'noRetaliation', 'allAdjacent', 'multiAttack', 'attackSpell']));
    expect(shooter.conditional).toBe(true);
  });
});

describe('scoreCreatureStack casters and morale-immune units', () => {
  it('evaluates spellcaster action replacement, damage reductions, and undead stacks', () => {
    const caster = scoreCreatureStack({
      name: 'Faerie Dragon',
      count: 5,
      attack: 1,
      defense: 1,
      damageMin: 0,
      damageMax: 0,
      health: 100,
      shooter: false,
      combatTraits: {
        abilities: [
          {type: 'NO_MELEE_PENALTY'},
          {type: 'CASTS', val: 2},
          {type: 'SPECIFIC_SPELL_POWER', subtype: 'core:lightningBolt', val: 50},
          {type: 'SPELLCASTER', subtype: 'core:lightningBolt', val: 3},
          {type: 'SPELLCASTER', subtype: '', val: 1},
          {type: 'GENERAL_DAMAGE_REDUCTION', val: 25},
          {type: 'GENERAL_DAMAGE_REDUCTION', val: 10, subtype: 0},
          {type: 'GENERAL_DAMAGE_REDUCTION', val: 15, subtype: 1},
          {type: 'PERCENTAGE_DAMAGE_BOOST', val: 10, valueType: 'BASE_NUMBER'},
          {type: 'PERCENTAGE_DAMAGE_BOOST', val: 10, valueType: 'PERCENT_TO_BASE'},
        ],
      },
    });

    expect(caster.castsPerTurn).toBeCloseTo(2 / 3);
    expect(caster.magicRoundDamage).toBeGreaterThan(0);
    expect(caster.effectsMultiplier).toBe(1);
    expect(caster.tags).toContain('attackSpell');

    const undead = scoreCreatureStack({
      name: 'Skeleton',
      count: 10,
      damageMin: 1,
      damageMax: 3,
      health: 6,
      morale: 3,
      nativeFlags: {undead: true},
      combatTraits: {abilities: []},
    });

    expect(undead.total).toBeGreaterThan(0);

    const unlimitedShooter = scoreCreatureStack({
      name: 'Infinite Archer',
      count: 2,
      shooter: true,
      damageMin: 2,
      damageMax: 4,
      health: 10,
      combatTraits: {abilities: [{type: 'NO_MELEE_PENALTY'}]},
    });

    expect(unlimitedShooter.attacksPerTurn).toBe(1);
    expect(unlimitedShooter.conditional).toBe(false);
  });
});

it.each([
  ['damageTypeMelee', 0, false],
  ['damageTypeRanged', 1, true],
  ['damageTypeAll', -1, false],
])('uses the engine subtype %s for physical damage', (symbol, numeric, shooter) => {
  const creature = {
    name: 'Training stack',
    count: 10,
    damageMin: 5,
    damageMax: 5,
    health: 20,
    shooter,
  };

  function withSubtype(subtype) {
    const abilities = [
      {type: 'GENERAL_DAMAGE_REDUCTION', val: 20, subtype},
      {type: 'PERCENTAGE_DAMAGE_BOOST', val: 20, subtype},
    ];

    return scoreCreatureStack({...creature, combatTraits: {abilities}});
  }

  const baseline = scoreCreatureStack(creature);
  const symbolic = withSubtype(symbol);
  const historical = withSubtype(numeric);

  expect(symbolic).toEqual(historical);
  expect(symbolic.total).toBeGreaterThan(baseline.total);

  if (symbol === 'damageTypeAll') {
    expect(symbolic.physicalRoundDamage).toBe(baseline.physicalRoundDamage);
  } else {
    expect(symbolic.physicalRoundDamage).toBeGreaterThan(baseline.physicalRoundDamage);
  }
});

const REDUCTION_UNIT = {
  name: 'Archer',
  count: 10,
  attack: 15,
  defense: 15,
  damageMin: 5,
  damageMax: 5,
  health: 20,
  speed: 8,
}
const CATALOGUE_REDUCTION = {
  abilities: [
    { type: 'GENERAL_DAMAGE_REDUCTION', val: 40, subtype: 'damageTypeAll' },
  ],
}

describe('native physical damage reduction', () => {
  it('uses the measured melee and ranged values without adding the catalogue', () => {
    const expected = scoreCreatureStack({
      ...REDUCTION_UNIT,
      combatTraits: CATALOGUE_REDUCTION,
    })
    const measured = scoreCreatureStack({
      ...REDUCTION_UNIT,
      combatTraits: {
        abilities: [{ type: 'GENERAL_DAMAGE_REDUCTION', val: 10 }],
      },
      physicalDamageReduction: { melee: 60, ranged: 20 },
    })

    expect(measured.total).toBe(expected.total)
  })

  it('lets a pair of measured zeroes override a nonzero catalogue reduction', () => {
    const expected = scoreCreatureStack(REDUCTION_UNIT)
    const measured = scoreCreatureStack({
      ...REDUCTION_UNIT,
      combatTraits: CATALOGUE_REDUCTION,
      physicalDamageReduction: { melee: 0, ranged: 0 },
    })

    expect(measured.total).toBe(expected.total)
  })

  it('accepts the upper limit on the native pair', () => {
    const partial = scoreCreatureStack({
      ...REDUCTION_UNIT,
      physicalDamageReduction: { melee: 90, ranged: 90 },
    })
    const complete = scoreCreatureStack({
      ...REDUCTION_UNIT,
      physicalDamageReduction: { melee: 100, ranged: 100 },
    })

    expect(complete.total).toBeGreaterThan(partial.total)
  })

  it.each([
    undefined,
    null,
    [],
    '0',
    { ranged: 20 },
    { melee: 0 },
    { melee: '0', ranged: 20 },
    { melee: -1, ranged: 20 },
    { melee: 101, ranged: 20 },
    { melee: 0, ranged: Number.NaN },
    { melee: 0, ranged: Number.POSITIVE_INFINITY },
  ])('uses the catalogue for an absent or invalid pair %j', (measurement) => {
    const unit = { ...REDUCTION_UNIT, combatTraits: CATALOGUE_REDUCTION }
    const expected = scoreCreatureStack(unit)
    const measured = scoreCreatureStack({
      ...unit,
      physicalDamageReduction: measurement,
    })

    expect(measured.total).toBe(expected.total)
  })
})
