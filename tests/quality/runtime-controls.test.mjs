import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {cheatCodes, cheatObstacle, unavailableReason} from '../../web/cheat-codes.mjs';
import {requestHostedMatch} from '../../web/hosted-match-request.mjs';
import {createActionFeedback} from '../../web/action-feedback.mjs';
import {controlNetworkLimits, reachLimit} from './network-limit-fixture.mjs';

let limits;

beforeEach(() => {
  limits = controlNetworkLimits();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('cheat-codes', () => {
  it('names what blocks each cheat', () => {
    expect(cheatObstacle(cheatCodes[0], {})).toBe('notReady');
    expect(cheatObstacle(cheatCodes[0], {cheatReady: true, cheatsAllowed: false})).toBe('disabled');
    expect(cheatObstacle(cheatCodes[1], {cheatReady: true, cheatsAllowed: true})).toBe('needsHero');
    expect(cheatObstacle(cheatCodes[4], {cheatReady: true, cheatsAllowed: true})).toBe('needsTown');
    expect(cheatObstacle(cheatCodes[0], {cheatReady: true, cheatsAllowed: true})).toBeNull();
    expect(cheatObstacle(cheatCodes[1], {cheatReady: true, cheatsAllowed: true, heroName: 'Sandro'})).toBeNull();
    expect(cheatObstacle(cheatCodes[4], {cheatReady: true, cheatsAllowed: true, selectedTownName: 'Goonk'})).toBeNull();
  });

  it('explains why cheats are unavailable and allows valid player, hero, and town targets', () => {
    expect(cheatCodes).toHaveLength(8);
    expect(unavailableReason(cheatCodes[0])).toContain('Disponible pendant ton tour');
    expect(unavailableReason(cheatCodes[0], {cheatReady: true, cheatsAllowed: false})).toContain('désactivés');
    expect(unavailableReason(cheatCodes[1], {cheatReady: true, cheatsAllowed: true})).toBe('Sélectionne un héros.');
    expect(unavailableReason(cheatCodes[4], {cheatReady: true, cheatsAllowed: true})).toBe('Ouvre ou sélectionne une ville.');
    expect(unavailableReason(cheatCodes[0], {cheatReady: true, cheatsAllowed: true})).toBe('');
    expect(unavailableReason(cheatCodes[1], {cheatReady: true, cheatsAllowed: true, heroName: 'Sandro'})).toBe('');
    expect(unavailableReason(cheatCodes[4], {cheatReady: true, cheatsAllowed: true, selectedTownName: 'Goonk'})).toBe('');
  });
});

describe('requestHostedMatch', () => {
  it('returns immediate responses, retries transient gateway errors/timeouts, and stops at deadline', async () => {
    let now = 0;
    vi.stubGlobal('performance', {now: () => now});

    const okResponse = {status: 200};
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(okResponse));
    await expect(requestHostedMatch('/rooms', {method: 'GET'})).resolves.toBe(okResponse);

    const onWait = vi.fn();
    const timeoutError = Object.assign(new Error('timeout'), {name: 'TimeoutError'});
    const retryFetch = vi.fn()
      .mockResolvedValueOnce({status: 503})
      .mockRejectedValueOnce(timeoutError)
      .mockRejectedValueOnce(new TypeError('network'))
      .mockResolvedValueOnce({status: 201});
    vi.stubGlobal('fetch', retryFetch);
    const pendingRetry = requestHostedMatch('/rooms', {}, onWait);
    await reachLimit(limits, 750);
    await reachLimit(limits, 1500);
    await reachLimit(limits, 3000);
    await expect(pendingRetry).resolves.toEqual({status: 201});
    expect(onWait).toHaveBeenCalledTimes(3);

    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new SyntaxError('bad')));
    await expect(requestHostedMatch('/rooms', {})).rejects.toThrow('bad');

    now = 0;
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => {
      now += 95000;
      return {status: 502};
    }));
    await expect(requestHostedMatch('/rooms', {})).resolves.toEqual({status: 502});

    now = 0;
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => {
      now += 95000;
      throw new TypeError('offline');
    }));
    await expect(requestHostedMatch('/rooms', {})).rejects.toThrow('offline');
  });
});

function createButton() {
  const attrs = new Map();
  const button = {
    isConnected: true,
    disabled: false,
    setAttribute: (name, value) => attrs.set(name, value),
    getAttribute: (name) => attrs.get(name),
    removeAttribute: (name) => attrs.delete(name),
    closest: (selector) => (selector === 'button' ? button : null),
  };
  return button;
}

function openFeedback() {
  const root = new EventTarget();
  const feedback = createActionFeedback(root);
  const click = (target) => {
    const event = new Event('click');
    Object.defineProperty(event, 'target', {value: target});
    root.dispatchEvent(event);
  };
  return {feedback, click};
}

describe('createActionFeedback', () => {
  it('tracks slow clicks, marks buttons busy, observes state changes, and clears on timeout', async () => {
    const {feedback, click} = openFeedback();
    const firstButton = createButton();
    const secondButton = createButton();

    feedback.observe({mode: 'map'});
    feedback.paint();
    click({});
    feedback.begin(5, {mode: 'map'});

    click(firstButton);
    feedback.begin(999, {mode: 'map'});
    firstButton.disabled = true;
    feedback.begin(5, {mode: 'map'});
    firstButton.disabled = false;

    const baseState = {
      mode: 'lobby',
      buildings: [{id: 1, built: true}],
      spellbook: {page: 0, school: -1, spells: [{id: 10}]},
      armies: [{slots: [null, {id: 3, count: 5}]}],
    };
    feedback.begin(22, baseState);
    expect(feedback.starting).toBe(true);
    feedback.begin(22, baseState);
    await Promise.resolve();
    expect(firstButton.disabled).toBe(true);
    expect(firstButton.getAttribute('aria-busy')).toBe('true');

    feedback.observe({mode: 'load'});
    expect(feedback.starting).toBe(true);
    feedback.observe({mode: 'map'});
    expect(feedback.starting).toBe(false);
    expect(firstButton.disabled).toBe(false);

    click(firstButton);
    feedback.begin(39, {mode: 'town'});
    click(secondButton);
    feedback.begin(39, {mode: 'town'});
    await Promise.resolve();
    expect(secondButton.disabled).toBe(true);
    secondButton.disabled = false;
    feedback.paint();
    expect(secondButton.disabled).toBe(true);
    feedback.observe({mode: 'town'});
    expect(secondButton.disabled).toBe(true);
    feedback.observe({mode: 'town', openTownHall: true});
    expect(secondButton.disabled).toBe(false);

    click(secondButton);
    feedback.begin(5, {mode: 'map'});
    feedback.clear();
    await Promise.resolve();
    expect(secondButton.disabled).toBe(false);
  });

  it('releases a waiting button once its limit is reached', async () => {
    const {feedback, click} = openFeedback();
    const secondButton = createButton();
    click(secondButton);
    feedback.begin(5, {mode: 'map'});
    secondButton.isConnected = false;
    await reachLimit(limits, 15000);
    expect(secondButton.disabled).toBe(true);
    secondButton.isConnected = true;
    secondButton.disabled = false;

    feedback.begin(22, {mode: 'map'});
    await Promise.resolve();
    expect(secondButton.disabled).toBe(true);
    await reachLimit(limits, 90000);
    expect(feedback.starting).toBe(false);
    expect(secondButton.disabled).toBe(false);
  });
});
