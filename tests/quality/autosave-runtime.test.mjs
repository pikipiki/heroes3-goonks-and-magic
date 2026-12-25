import {it, expect, vi, afterEach} from 'vitest';
import {createAutosave, installAutosave} from '../../web/autosave.mjs';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function recordedWindow() {
  const winListeners = new Map();
  const command = vi.fn();
  const dispatched = [];
  const fakeWindow = {
    Module: {_vcmiMobileCommand: command},
    addEventListener: (name, handler) => winListeners.set(name, handler),
    dispatchEvent: (event) => dispatched.push(event),
  };

  return {fakeWindow, winListeners, command, dispatched};
}

it('coordinates battle deferral, timeouts, online filenames and persistence', async () => {
  let now = 1000;
  const requests = [];
  const statuses = [];
  const controller = createAutosave({
    request: (requestId) => requests.push(requestId),
    onStatus: (entry) => statuses.push(entry),
    clock: () => now,
  });

  controller.update({mode: 'map', autosaveAllowed: true});
  await Promise.resolve();

  expect(requests).toEqual([1]);
  expect(statuses.at(-1).phase).toBe('saving');

  controller.tick();

  expect(requests).toEqual([1]);

  controller.accepted({id: 99, accepted: false});
  controller.accepted({id: 1, accepted: true});
  controller.accepted({id: 1, accepted: false});

  expect(statuses.at(-1).phase).toBe('waiting');

  controller.update({mode: 'map', autosaveAllowed: true, heroMoving: true});
  controller.tick();

  expect(statuses.at(-1).phase).toBe('waiting');

  controller.update({mode: 'map', autosaveAllowed: true, onlineGame: true});
  controller.tick();

  expect(requests).toEqual([1, 2]);

  controller.persisted({path: '/saves/other.vsgm1', ok: true});
  controller.persisted({path: '/saves/GOONK-ONLINE-AUTO.VSGM1', ok: false});

  expect(statuses.at(-1).error).toContain('Sauvegarde locale impossible');

  controller.tick();
  now += 70000;
  controller.tick();

  expect(statuses.some((entry) => entry.error?.includes('précédente'))).toBe(true);

  controller.persisted({path: '/saves/goonk-online-auto.vsgm1', ok: false, error: 'disk'});

  expect(statuses.at(-1).error).toBe('disk');

  controller.update({mode: 'battle', autosaveAllowed: false});

  expect(statuses.at(-1).deferred).toBe(true);

  controller.update({mode: 'map', autosaveAllowed: true});
  await Promise.resolve();
  controller.persisted({path: '/saves/goonk-auto.vsgm1', ok: true});

  expect(statuses.at(-1).phase).toBe('saved');

  const minimal = createAutosave({request: () => {}});

  minimal.update({mode: 'lobby', autosaveAllowed: false});
  minimal.update({mode: 'map', autosaveAllowed: true});
  await Promise.resolve();
});

it('installs window, interval and visibility listeners', () => {
  vi.useFakeTimers();

  const docListeners = new Map();
  const {fakeWindow, winListeners, command, dispatched} = recordedWindow();
  const fakeDocument = {
    hidden: false,
    addEventListener: (name, handler) => docListeners.set(name, handler),
  };

  vi.stubGlobal('window', fakeWindow);
  vi.stubGlobal('document', fakeDocument);
  vi.stubGlobal('CustomEvent', class {
    constructor(type, options) {
      this.type = type;
      this.detail = options?.detail;
    }
  });

  const controller = installAutosave();

  expect(controller).toBeDefined();
  expect(() => winListeners.get('goonk-state')({detail: null})).not.toThrow();

  winListeners.get('goonk-state')({detail: {mode: 'map', autosaveAllowed: true}});
  winListeners.get('goonk-save-now')();
  winListeners.get('goonk-autosave-accepted')({detail: {id: 1, accepted: false}});
  winListeners.get('goonk-save-persisted')({detail: {path: '/goonk-auto.vsgm1', ok: true}});
  vi.advanceTimersByTime(10000);
  fakeDocument.hidden = true;
  vi.advanceTimersByTime(10000);
  docListeners.get('visibilitychange')();
  fakeDocument.hidden = false;
  docListeners.get('visibilitychange')();

  expect(command).toHaveBeenCalled();
  expect(dispatched.length).toBeGreaterThan(0);
});

it.each([
  ['goonk-autosave-accepted', {id: '1', accepted: false}],
  ['goonk-autosave-accepted', {id: 1}],
  ['goonk-save-persisted', null],
  ['goonk-save-persisted', {ok: true}],
  ['goonk-save-persisted', {path: '/goonk-auto.vsgm1'}],
  ['goonk-save-persisted', {path: '/goonk-auto.vsgm1', ok: false, error: 5}],
  ['goonk-save-persisted', undefined],
])('keeps the running save after an unreadable %s answer', (type, detail) => {
  vi.useFakeTimers();

  const {fakeWindow, winListeners, command} = recordedWindow();

  vi.stubGlobal('window', fakeWindow);
  vi.stubGlobal('document', {addEventListener: () => {}});
  installAutosave();
  winListeners.get('goonk-state')({detail: {mode: 'map', autosaveAllowed: true}});
  winListeners.get('goonk-save-now')();

  expect(command).toHaveBeenCalledOnce();

  winListeners.get(type)({});
  winListeners.get(type)({detail});

  expect(fakeWindow.goonkAutosaveStatus.phase).toBe('saving');
});
