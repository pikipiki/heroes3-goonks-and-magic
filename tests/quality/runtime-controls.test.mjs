import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {cheatCodes, unavailableReason} from '../../web/cheat-codes.mjs';
import {requestHostedMatch} from '../../web/hosted-match-request.mjs';
import {createActionFeedback} from '../../web/action-feedback.mjs';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('cheat-codes', () => {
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
    await vi.advanceTimersByTimeAsync(750);
    await vi.advanceTimersByTimeAsync(1500);
    await vi.advanceTimersByTimeAsync(3000);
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

describe('createActionFeedback', () => {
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

  it('tracks slow clicks, marks buttons busy, observes state changes, and clears on timeout', async () => {
    const root = new EventTarget();
    const feedback = createActionFeedback(root);
    const firstButton = createButton();
    const secondButton = createButton();
    const click = (target) => {
      const event = new Event('click');
      Object.defineProperty(event, 'target', {value: target});
      root.dispatchEvent(event);
    };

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

    click(secondButton);
    feedback.begin(5, {mode: 'map'});
    secondButton.isConnected = false;
    vi.advanceTimersByTime(15000);
    expect(secondButton.disabled).toBe(false);
  });
});
