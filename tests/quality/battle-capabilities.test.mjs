import {afterEach, describe, expect, it, vi} from 'vitest';
import {battleCapabilities, battleTeamCapabilities} from '../../web/battle-phase.mjs';
import {
  battleLossEstimates,
  battleOneClick,
  defaultBattleView,
  setBattleLossEstimates,
  setBattleOneClick,
  setDefaultBattleView,
  setSpellOneClick,
  spellOneClick,
} from '../../web/battle-preferences.mjs';
import {createBattleAutocombat} from '../../web/battle-autocombat.mjs';
import {canCancelSpell, createSpellTargetingRecovery, spellTargetCell} from '../../web/spell-targeting.mjs';
import {spellSchoolIds, spellSchoolIndex} from '../../web/spell-schools.mjs';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('spell-schools and battle-phase', () => {
  it('maps spell schools and computes battle unit and team capabilities', () => {
    expect(spellSchoolIds).toEqual([-1, 0, 2, 1, 3]);
    expect(spellSchoolIndex(-1)).toBe(0);
    expect(spellSchoolIndex(2)).toBe(2);
    expect(spellSchoolIndex(99)).toBe(-1);

    expect(battleCapabilities({tacticsMode: true, canAct: true, canEndTactics: true})).toEqual({
      tactics: true,
      combatReady: false,
      targeting: false,
      move: true,
      magic: false,
      endTactics: true,
    });
    expect(battleCapabilities({mode: 'battle', round: 1, canAct: true, spellTargeting: true, canUseMagic: false})).toEqual({
      tactics: false,
      combatReady: true,
      targeting: true,
      move: true,
      magic: false,
      endTactics: false,
    });
    expect(battleCapabilities({mode: 'battle', autoCombat: true, canAct: true})).toEqual({
      tactics: false,
      combatReady: false,
      targeting: false,
      move: false,
      magic: false,
      endTactics: false,
    });
    expect(battleCapabilities({mode: 'battle', spellTargeting: true, manualControl: false})).toEqual({
      tactics: false,
      combatReady: false,
      targeting: false,
      move: false,
      magic: false,
      endTactics: false,
    });
    expect(battleCapabilities({mode: 'battle', spellTargeting: true})).toEqual({
      tactics: false,
      combatReady: false,
      targeting: false,
      move: false,
      magic: false,
      endTactics: false,
    });
    expect(battleCapabilities({mode: 'battle', canAct: true})).toEqual({
      tactics: false,
      combatReady: false,
      targeting: false,
      move: false,
      magic: false,
      endTactics: false,
    });

    expect(battleTeamCapabilities({mode: 'battle', round: 1, canAct: true, canRetreat: true, canAutoCombat: true})).toEqual({
      retreat: true,
      auto: true,
    });
    expect(battleTeamCapabilities({mode: 'battle', round: 1, canQueueAutoCombat: true})).toEqual({
      retreat: false,
      auto: true,
    });
    expect(battleTeamCapabilities({mode: 'battle', round: 1, spellTargeting: true})).toEqual({
      retreat: false,
      auto: true,
    });
    expect(battleTeamCapabilities({mode: 'map', canAutoCombat: true})).toEqual({
      retreat: false,
      auto: false,
    });
  });
});

describe('battle-preferences', () => {
  it('reads, persists, falls back on storage errors, and dispatches preference events', () => {
    const store = new Map();
    const storage = {
      getItem: (itemKey) => (store.has(itemKey) ? store.get(itemKey) : null),
      setItem: (itemKey, itemValue) => store.set(itemKey, itemValue),
    };
    const broken = {
      getItem() {
        throw new Error('denied');
      },
      setItem() {
        throw new Error('denied');
      },
    };
    const dispatched = [];

    vi.stubGlobal('dispatchEvent', (event) => dispatched.push(event.type));
    vi.stubGlobal('localStorage', undefined);

    expect(defaultBattleView()).toBe('classic');
    expect(setDefaultBattleView('classic')).toBe('classic');
    expect(setDefaultBattleView('vertical', storage)).toBe('vertical');
    expect(defaultBattleView(storage)).toBe('vertical');
    expect(setDefaultBattleView('other', storage)).toBe('classic');
    expect(defaultBattleView(broken)).toBe('classic');
    expect(setDefaultBattleView('vertical', broken)).toBe('vertical');

    expect(battleOneClick()).toBe(false);
    expect(setBattleOneClick(false)).toBe(false);
    expect(battleOneClick(storage)).toBe(false);
    expect(setBattleOneClick(true, storage)).toBe(true);
    expect(battleOneClick(storage)).toBe(true);
    expect(setBattleOneClick(false, broken)).toBe(false);
    expect(battleOneClick(broken)).toBe(false);

    expect(spellOneClick()).toBe(false);
    expect(setSpellOneClick(false)).toBe(false);
    expect(spellOneClick(storage)).toBe(false);
    expect(setSpellOneClick(true, storage)).toBe(true);
    expect(spellOneClick(storage)).toBe(true);
    expect(setSpellOneClick(false, broken)).toBe(false);
    expect(spellOneClick(broken)).toBe(false);

    expect(battleLossEstimates()).toBe(true);
    expect(setBattleLossEstimates(true)).toBe(true);
    expect(battleLossEstimates(storage)).toBe(true);
    expect(setBattleLossEstimates(false, storage)).toBe(false);
    expect(battleLossEstimates(storage)).toBe(false);
    expect(setBattleLossEstimates(true, broken)).toBe(true);
    expect(battleLossEstimates(broken)).toBe(true);

    vi.stubGlobal('dispatchEvent', undefined);

    expect(setBattleOneClick(true, storage)).toBe(true);
    expect(setBattleLossEstimates(false, storage)).toBe(false);

    expect(dispatched).toEqual([
      'goonk-battle-click-preference',
      'goonk-battle-click-preference',
      'goonk-battle-click-preference',
      'goonk-battle-loss-preference',
      'goonk-battle-loss-preference',
      'goonk-battle-loss-preference',
    ]);
  });
});

describe('createBattleAutocombat', () => {
  it('queues, sends, retries, confirms, aborts, and times out autocombat transitions', () => {
    const commands = [];
    const changes = [];
    const errors = [];
    let currentTime = 1000;
    const controller = createBattleAutocombat({
      command: (...args) => commands.push(args),
      onChange: (value) => changes.push(value),
      onError: (message) => errors.push(message),
      clock: () => currentTime,
      retry: 500,
      timeout: 2000,
    });

    controller.update({mode: 'battle'});

    expect(controller.request({mode: 'map', canAutoCombat: true}, true)).toBe(false);
    expect(controller.request({mode: 'battle', canQueueAutoCombat: true}, false)).toBe(false);

    expect(controller.request({mode: 'battle', canQueueAutoCombat: true}, true)).toBe(true);
    expect(controller.pending).toMatchObject({enabled: true, sent: null, round: 0});
    expect(controller.request({mode: 'battle', canAutoCombat: true}, true)).toBe(false);
    expect(commands).toEqual([]);

    controller.update({mode: 'battle', canAutoCombat: true, autoCombat: false});

    expect(commands).toEqual([[44, 1]]);

    currentTime = 1200;
    controller.update({mode: 'battle', canAutoCombat: true, autoCombat: false});

    expect(commands).toEqual([[44, 1]]);

    currentTime = 1600;
    controller.update({mode: 'battle', canAutoCombat: true, autoCombat: false});

    expect(commands).toEqual([[44, 1], [44, 1]]);

    controller.update({mode: 'battle', canAutoCombat: true, autoCombat: true});

    expect(controller.pending).toBeNull();

    expect(controller.request({mode: 'battle', round: 3, canAutoCombat: true}, false)).toBe(true);
    expect(commands.at(-1)).toEqual([44, 0]);

    controller.update({mode: 'battle', round: 2, autoCombat: true});

    expect(controller.pending).toBeNull();

    currentTime = 5000;

    expect(controller.request({mode: 'battle', round: 4, canAutoCombat: true}, true)).toBe(true);

    currentTime = 7000;
    controller.update({mode: 'battle', round: 4, autoCombat: false});

    expect(errors).toEqual(['Autocombat did not respond. Try again.']);

    const defaults = createBattleAutocombat({command: () => {}, timeout: 0});

    expect(defaults.request({mode: 'battle', canAutoCombat: true}, true)).toBe(true);

    defaults.update({mode: 'battle', autoCombat: false});

    expect(defaults.pending).toBeNull();
    expect(changes).toContain(true);
    expect(changes).toContain(null);
  });
});

describe('spell-targeting', () => {
  it('validates spell cancellation, picks nearest legal cell, and recovers queued actions', () => {
    expect(canCancelSpell({mode: 'battle', spellTargeting: true, round: 1})).toBe(true);
    expect(canCancelSpell({mode: 'battle', spellTargeting: true})).toBe(false);
    expect(canCancelSpell({mode: 'battle', spellTargeting: true, autoCombat: true, round: 1})).toBe(false);

    expect(spellTargetCell({}, null)).toBeNull();
    expect(spellTargetCell({}, {x: 1, y: 1})).toBeNull();
    expect(spellTargetCell({battleCells: [{x: 0, y: 0, spellTarget: false}, {x: 10, y: 10, id: 2}]}, {x: 1, y: 1})).toBeNull();
    expect(spellTargetCell({battleCells: [{x: 0, y: 0, id: 1}, {x: 10, y: 10, id: 2}]}, {x: 9, y: 9})).toEqual({x: 10, y: 10, id: 2});

    const commands = [];
    const errors = [];
    let currentTime = 100;
    const recovery = createSpellTargetingRecovery({
      command: (...args) => commands.push(args),
      onError: (message) => errors.push(message),
      clock: () => currentTime,
    });
    const baseState = {mode: 'battle', spellTargeting: true, round: 2, activeStack: 7};

    recovery.update(baseState);

    expect(recovery.request({mode: 'map'}, 44, 1)).toBe(false);
    expect(recovery.request(baseState)).toBe(true);
    expect(recovery.request(baseState)).toBe(false);

    recovery.update(baseState);
    recovery.update({...baseState, spellTargeting: false});

    expect(recovery.pending).toBeNull();

    expect(recovery.request(baseState, 44, 1)).toBe(true);

    recovery.update({...baseState, spellTargeting: false, canAutoCombat: false});

    expect(recovery.pending).not.toBeNull();

    recovery.update({...baseState, spellTargeting: false, canAutoCombat: true});

    expect(commands.at(-1)).toEqual([44, 1]);

    expect(recovery.request(baseState, 38, 0)).toBe(true);

    recovery.update({...baseState, spellTargeting: false, canAct: true, canRetreat: true});

    expect(commands.at(-1)).toEqual([38, 0]);

    expect(recovery.request({...baseState, activeStack: undefined}, 12, 5)).toBe(true);

    recovery.update({...baseState, spellTargeting: false, canAct: true});

    expect(commands.at(-1)).toEqual([12, 5]);

    expect(recovery.request(baseState, 12, 6)).toBe(true);

    recovery.update({...baseState, spellTargeting: false, canAct: true, activeStack: 8});

    expect(recovery.pending).not.toBeNull();

    recovery.update({...baseState, mode: 'map'});

    expect(recovery.pending).toBeNull();

    expect(recovery.request(baseState, 12, 7)).toBe(true);

    currentTime = 5200;
    recovery.update(baseState);

    expect(errors).toEqual(['Spell cancellation was not confirmed. Try Cancel spell again.']);

    vi.useFakeTimers();

    const defaultRecovery = createSpellTargetingRecovery({command: () => {}});

    expect(defaultRecovery.request(baseState)).toBe(true);

    vi.advanceTimersByTime(5100);
    defaultRecovery.update(baseState);

    expect(defaultRecovery.pending).toBeNull();

    vi.useRealTimers();
  });
});
