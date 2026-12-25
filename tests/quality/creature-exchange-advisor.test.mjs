import {describe, expect, it} from 'vitest';
import {adviseCreatureExchange} from '../../web/creature-exchange-advisor.mjs';

function makeUnit(overrides = {}) {
  return {
    id: 1,
    slot: 0,
    name: 'Pikeman',
    count: 10,
    attack: 4,
    defense: 5,
    damageMin: 1,
    damageMax: 3,
    health: 10,
    speed: 4,
    combatTraits: {abilities: []},
    ...overrides,
  };
}

describe('adviseCreatureExchange merge and empty-slot flows', () => {
  it('returns null for invalid candidates and recommends merging matching stacks in FR and EN', () => {
    expect(adviseCreatureExchange(null)).toBeNull();
    expect(adviseCreatureExchange({name: 'Zero', count: 0})).toBeNull();

    const pikeman = makeUnit({id: 1, slot: 2, name: 'Pikeman', count: 10});
    const mergedFr = adviseCreatureExchange(makeUnit({id: 1, count: 5}), [pikeman], 'fr');

    expect(mergedFr).toMatchObject({verdict: 'recommended', action: 'merge', targetSlot: 2, shortBadge: 'Fusion'});
    expect(mergedFr.headline).toContain('fusionner');

    const mergedEn = adviseCreatureExchange(makeUnit({id: undefined, name: 'ZeroPower', count: 5, damageMin: 0, damageMax: 0}), [
      makeUnit({id: undefined, slot: undefined, name: 'ZeroPower', count: 1, damageMin: 0, damageMax: 0}),
    ], 'en');

    expect(mergedEn).toMatchObject({action: 'merge', targetSlot: null, deltaPercent: 100, shortBadge: 'Merge'});
  });

  it('evaluates adding into empty slots with morale, speed, and ranged synergy in FR and EN', () => {
    const livingArmy = [
      makeUnit({id: 1, slot: 0, name: 'Swordsman', count: 50, attack: 10, defense: 12, damageMin: 6, damageMax: 9, health: 35, speed: 6}),
      {slot: 1, name: '', count: 0},
    ];
    const archer = makeUnit({id: 2, name: 'Archer', count: 12, speed: 4, shooter: true, shots: 12, combatTraits: {abilities: [{type: 'SHOOTER'}]}});
    const addFr = adviseCreatureExchange(archer, livingArmy, 'fr');

    expect(addFr).toMatchObject({action: 'add', verdict: 'recommended', targetSlot: 1, shortBadge: 'Ajouter'});
    expect(addFr.teamNotes.some((note) => note.text.includes('premier tireur'))).toBe(true);
    expect(addFr.teamNotes.some((note) => note.text.includes('Ralentit'))).toBe(true);

    const weakUndead = makeUnit({id: 3, name: 'Skeleton', count: 1, attack: 1, defense: 1, damageMin: 1, damageMax: 1, health: 6, speed: 6, nativeFlags: {undead: true}});
    const hurtEn = adviseCreatureExchange(weakUndead, [livingArmy[0]], 'en');

    expect(hurtEn).toMatchObject({action: 'add', verdict: 'not-recommended', shortBadge: 'Skip'});
    expect(hurtEn.teamNotes.some((note) => note.text.includes('Undead in a living army'))).toBe(true);

    const mixedUndead = makeUnit({id: 4, name: 'Wight', count: 6, attack: 7, defense: 7, damageMin: 3, damageMax: 5, health: 18, speed: 6, nativeFlags: {undead: true}});
    const hugeLiving = [makeUnit({id: 1, slot: 0, name: 'Angel', count: 8, attack: 20, defense: 20, damageMin: 50, damageMax: 50, health: 200, speed: 12})];
    const mixedFr = adviseCreatureExchange(mixedUndead, hugeLiving, 'fr');

    expect(mixedFr.action).toBe('add');
    expect(['neutral', 'not-recommended']).toContain(mixedFr.verdict);

    const alreadyUndead = [
      makeUnit({id: 1, slot: 0, name: 'Zombie', count: 5, speed: 4, nativeFlags: {undead: true}}),
      makeUnit({id: 2, slot: 1, name: 'Footman', count: 5, speed: 4}),
    ];
    const secondUndead = adviseCreatureExchange(makeUnit({id: 3, name: 'Ghost', count: 4, speed: 6, nativeFlags: {undead: true}}), alreadyUndead, 'en');

    expect(secondUndead.teamNotes.some((note) => note.text.includes('already active'))).toBe(true);

    const emptyRosterEn = adviseCreatureExchange(makeUnit({id: 9, name: 'Golem', count: 2, nativeFlags: {nonLiving: true}}), [], 'en');

    expect(emptyRosterEn.why).toContain('Strengthens your overall army power.');
  });
});

describe('adviseCreatureExchange full-army swap flows', () => {
  it('recommends swapping, neutral trades, and rejecting weaker stacks with speed, undead, and shooter trade-offs', () => {
    const fullArmy = Array.from({length: 7}, (unused, index) => makeUnit({
      id: index + 10,
      slot: index,
      name: `Guard ${index}`,
      count: index === 0 ? 1 : 20,
      attack: 8,
      defense: 8,
      damageMin: 4,
      damageMax: 6,
      health: 20,
      speed: index === 0 ? 3 : 7,
      shooter: index === 0,
      shots: index === 0 ? 12 : 0,
      nativeFlags: index === 0 ? {undead: true} : {},
    }));

    const dragon = makeUnit({
      id: 99,
      name: 'Dragon',
      count: 10,
      attack: 20,
      defense: 20,
      damageMin: 40,
      damageMax: 50,
      health: 200,
      speed: 12,
      combatTraits: {abilities: [{type: 'ADDITIONAL_ATTACK', val: 1}, {type: 'FLYING'}]},
    });
    const swapFr = adviseCreatureExchange(dragon, fullArmy, 'fr');

    expect(swapFr).toMatchObject({action: 'swap', verdict: 'recommended', targetSlot: 0});
    expect(swapFr.teamNotes.some((note) => note.text.includes('Supprime la pénalité'))).toBe(true);
    expect(swapFr.teamNotes.some((note) => note.text.includes('Accélère'))).toBe(true);
    expect(swapFr.teamNotes.some((note) => note.text.includes('seul tireur'))).toBe(true);

    const swapEn = adviseCreatureExchange(dragon, fullArmy, 'en');

    expect(swapEn).toMatchObject({action: 'swap', verdict: 'recommended'});
    expect(swapEn.why).toContain('Higher damage per turn');
    expect(swapEn.why).toContain('more total HP');
    expect(swapEn.why).toContain('faster');

    const identicalArmy = Array.from({length: 7}, (unused, index) => makeUnit({
      id: index + 20,
      slot: index,
      name: `Clone ${index}`,
      count: 10,
      attack: 8,
      defense: 8,
      damageMin: 4,
      damageMax: 6,
      health: 20,
      speed: 6,
    }));
    const twinFr = adviseCreatureExchange(makeUnit({id: 50, name: 'Twin', count: 10, attack: 8, defense: 8, damageMin: 4, damageMax: 6, health: 20, speed: 6, nativeFlags: {nonLiving: true}}), identicalArmy, 'fr');

    expect(twinFr).toMatchObject({action: 'swap', verdict: 'neutral', shortBadge: '≈'});
    expect(twinFr.why).toContain('très proche');

    const twinEn = adviseCreatureExchange(makeUnit({id: 51, name: 'TwinEn', count: 10, attack: 8, defense: 8, damageMin: 4, damageMax: 6, health: 20, speed: 6, nativeFlags: {nonLiving: true}}), identicalArmy, 'en');

    expect(twinEn).toMatchObject({action: 'swap', verdict: 'neutral'});
    expect(twinEn.why).toContain('very close');

    const weaklingFr = adviseCreatureExchange(makeUnit({id: 52, name: 'Peasant', count: 1, attack: 1, defense: 1, damageMin: 1, damageMax: 1, health: 1, speed: 3}), identicalArmy, 'fr');

    expect(weaklingFr).toMatchObject({action: 'swap', verdict: 'not-recommended'});
    expect(weaklingFr.why).toContain('Dégâts par tour inférieurs');
    expect(weaklingFr.why).toContain('moins de PV cumulés');

    const weaklingEn = adviseCreatureExchange(makeUnit({id: 53, name: 'PeasantEn', count: 1, attack: 1, defense: 1, damageMin: 1, damageMax: 1, health: 1, speed: 3}), identicalArmy, 'en');

    expect(weaklingEn).toMatchObject({action: 'swap', verdict: 'not-recommended'});
    expect(weaklingEn.why).toContain('Lower damage per turn');
  });
});

it('compares both sides of a merge estimate without carrying native reduction into it', () => {
  const candidate = makeUnit({ count: 5 })
  const target = makeUnit({ slot: 2 })
  const realCandidate = {
    ...candidate,
    physicalDamageReduction: { melee: 80, ranged: 80 },
  }
  const realTarget = {
    ...target,
    physicalDamageReduction: { melee: 60, ranged: 60 },
  }
  const estimate = adviseCreatureExchange(candidate, [target], 'en')
  const advice = adviseCreatureExchange(realCandidate, [realTarget], 'en')

  expect(advice.action).toBe('merge')
  expect(advice.targetUnit).toBe(realTarget)
  expect(advice.targetScore).toBeGreaterThan(estimate.targetScore)
  expect(advice.candidateScore).toBeGreaterThan(estimate.candidateScore)
  expect(advice.netDelta).toBe(estimate.netDelta)
  expect(advice.deltaPercent).toBe(estimate.deltaPercent)
  expect(advice.netDelta).toBeGreaterThan(0)
})
