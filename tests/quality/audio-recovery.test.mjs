import {afterEach, describe, expect, test, vi} from 'vitest';
import {
  configurePlaybackSession, createAudioRecovery, installAudioRecovery, repairSDLAudio,
} from '../../web/audio-recovery.mjs';

afterEach(() => vi.unstubAllGlobals());

describe('physical audio output', () => {
  test('requests playback routing only when supported and needed', () => {
    const changeRoute = vi.fn();
    const audioSession = {get type() { return 'playback'; }, set type(value) { changeRoute(value); }};

    expect(configurePlaybackSession({audioSession})).toBe(true);
    expect(changeRoute).not.toHaveBeenCalled();

    const ambientSession = {type: 'ambient'};

    expect(configurePlaybackSession({audioSession: ambientSession})).toBe(true);
    expect(ambientSession.type).toBe('playback');
    expect(configurePlaybackSession(undefined)).toBe(false);
    expect(configurePlaybackSession({})).toBe(false);
    expect(configurePlaybackSession({get audioSession() { throw new Error('Unsupported'); }})).toBe(false);
  });

  test.each([
    undefined, {}, {SDL2: {audio: {}}},
    {SDL2: {audio: {scriptProcessorNode: {}}, audioContext: {state: 'closed'}}},
    {SDL2: {audio: {scriptProcessorNode: {}}}},
  ])('skips missing or closed SDL audio contexts', (module) => {
    expect(repairSDLAudio(module)).toBe(false);
  });

  function audioFixture(channels, channelCount) {
    const destination = {};
    const node = {
      bufferSize: 2048,
      channelCount,
      onaudioprocess: vi.fn(),
      connect: vi.fn(),
      disconnect: vi.fn(),
    };
    const replacement = {connect: vi.fn(), disconnect: vi.fn()};
    const context = {state: 'running', destination, createScriptProcessor: vi.fn(() => replacement)};
    const audio = {scriptProcessorNode: node, currentOutputBuffer: channels ? {numberOfChannels: channels} : undefined};

    return {module: {SDL2: {audioContext: context, audio}}, audio, context, node, replacement};
  }

  test.each([[4, 1, 4], [undefined, 1, 1], [undefined, undefined, 2]])(
    'reconnects the old processor and preserves its mixer while rebuilding output',
    (channels, channelCount, expectedChannels) => {
      const {module, context, audio, node, replacement} = audioFixture(channels, channelCount);
      const mixer = node.onaudioprocess;

      expect(repairSDLAudio(module)).toBe(true);
      expect(node.connect).toHaveBeenCalledWith(context.destination);

      node.disconnect.mockImplementation(() => { throw new Error('Already detached'); });

      expect(repairSDLAudio(module, {rebuild: true})).toBe(true);
      expect(context.createScriptProcessor).toHaveBeenCalledWith(2048, 0, expectedChannels);
      expect(replacement.connect).toHaveBeenCalledWith(context.destination);
      expect(replacement.onaudioprocess).toBe(mixer);
      expect(node.onaudioprocess).toBeNull();
      expect(audio.scriptProcessorNode).toBe(replacement);
    },
  );

  test('keeps the previous processor if connecting the replacement fails', () => {
    const {module, audio, node, replacement} = audioFixture(2, 2);

    replacement.connect.mockImplementation(() => { throw new Error('No destination'); });

    expect(repairSDLAudio(module, {rebuild: true})).toBe(false);
    expect(replacement.onaudioprocess).toBeNull();
    expect(replacement.disconnect).toHaveBeenCalledOnce();
    expect(audio.scriptProcessorNode).toBe(node);
    expect(node.disconnect).not.toHaveBeenCalled();
  });

  test('reuses SDL output when rebuilding is unavailable or the mixer has detached', () => {
    const {module, context, node} = audioFixture(2, 2);
    const createScriptProcessor = context.createScriptProcessor;

    node.onaudioprocess = null;

    expect(repairSDLAudio(module, {rebuild: true})).toBe(true);

    node.onaudioprocess = vi.fn();
    context.createScriptProcessor = undefined;

    expect(repairSDLAudio(module, {rebuild: true})).toBe(true);
    expect(node.connect).toHaveBeenCalledTimes(2);
    expect(createScriptProcessor).not.toHaveBeenCalled();
  });
});

describe('resume and observation', () => {
  test('subscribes to the active context and emits each new phase once', () => {
    let activeContext;
    const onChange = vi.fn();
    const recovery = createAudioRecovery({getContext: () => activeContext, isMuted: () => false, onChange});
    const first = {state: 'suspended', addEventListener: vi.fn(), removeEventListener: vi.fn()};
    const second = {state: 'closed', addEventListener: vi.fn()};

    expect(recovery.observe()).toBe('loading');

    activeContext = first;

    expect(recovery.observe()).toBe('paused');
    expect(recovery.observe()).toBe('paused');
    expect(first.addEventListener).toHaveBeenCalledWith('statechange', recovery.observe);

    activeContext = second;

    expect(recovery.observe()).toBe('closed');
    expect(first.removeEventListener).toHaveBeenCalledWith('statechange', recovery.observe);
    expect(second.addEventListener).toHaveBeenCalledWith('statechange', recovery.observe);
    expect(onChange.mock.calls.map(([state]) => state.phase)).toEqual(['loading', 'paused', 'closed']);
  });

  test('ignores a stale rejected attempt after a subsequent gesture resumes audio', async () => {
    const first = Promise.withResolvers();
    const context = {state: 'suspended', resume: vi.fn().mockReturnValueOnce(first.promise)};
    const onChange = vi.fn();
    const prepareOutput = vi.fn();
    const recovery = createAudioRecovery({getContext: () => context, isMuted: () => false, onChange, prepareOutput});
    const pending = recovery.resume();

    context.resume.mockImplementationOnce(async () => { context.state = 'running'; });

    expect(await recovery.resume({repair: true})).toBe(true);

    first.reject(new Error('Previous gesture'));

    expect(await pending).toBe(false);
    expect(onChange.mock.calls).toEqual([[{phase: 'running', error: ''}]]);
    expect(prepareOutput.mock.calls).toEqual([[{repair: false}], [{repair: true}]]);
  });

  test('ignores a stale successful attempt when the player mutes the context', async () => {
    const first = Promise.withResolvers();
    let muted = false;
    const context = {state: 'suspended', resume: vi.fn().mockReturnValueOnce(first.promise)};
    const recovery = createAudioRecovery({getContext: () => context, isMuted: () => muted});
    const pending = recovery.resume();

    context.resume.mockResolvedValueOnce(undefined);

    expect(await recovery.resume()).toBe(false);

    muted = true;
    context.state = 'running';
    first.resolve();

    expect(await pending).toBe(false);
    expect(await recovery.resume()).toBe(false);
    expect(recovery.observe()).toBe('muted');
  });

  test.each([new Error('Gesture needed'), 'Gesture needed'])(
    'reports a fresh resume rejection using an error or a string',
    async (error) => {
      const context = {state: 'interrupted', resume: vi.fn().mockRejectedValue(error)};
      const onChange = vi.fn();

      const prepareOutput = () => { throw new Error('Output route unavailable'); };

      const recovery = createAudioRecovery({getContext: () => context, isMuted: () => false, onChange, prepareOutput});

      expect(await recovery.resume()).toBe(false);
      expect(onChange).toHaveBeenLastCalledWith({phase: 'paused', error: 'Gesture needed'});
    },
  );

  test('waits for the SDL context and skips a closed context', async () => {
    let context;
    const onChange = vi.fn();
    const recovery = createAudioRecovery({getContext: () => context, isMuted: () => false, onChange});

    expect(await recovery.resume()).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith({phase: 'loading', error: ''});

    context = {state: 'closed'};

    expect(await recovery.resume()).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith({phase: 'closed', error: ''});
  });
});

test('recovers on gestures and visible lifecycle events using the browser defaults', async () => {
  const context = {state: 'suspended', resume: vi.fn(async () => { context.state = 'running'; })};
  const documentEvents = new EventTarget();

  documentEvents.visibilityState = 'hidden';

  const windowEvents = new EventTarget();

  windowEvents.navigator = {audioSession: {type: 'ambient'}};
  vi.stubGlobal('document', documentEvents);
  vi.stubGlobal('window', windowEvents);

  const recovery = installAudioRecovery({isMuted: () => false});

  expect(recovery.observe()).toBe('loading');

  windowEvents.Module = {};

  expect(recovery.observe()).toBe('loading');

  windowEvents.Module.SDL2 = {audioContext: context};
  windowEvents.dispatchEvent(new Event('focus'));

  expect(context.resume).not.toHaveBeenCalled();

  documentEvents.dispatchEvent(new Event('touchend'));

  expect(context.resume).toHaveBeenCalledOnce();
  expect(windowEvents.navigator.audioSession.type).toBe('playback');

  documentEvents.visibilityState = 'visible';
  context.state = 'suspended';
  windowEvents.dispatchEvent(new Event('pageshow'));

  expect(context.resume).toHaveBeenCalledTimes(2);
  expect(await recovery.resume()).toBe(true);
  expect(context.resume).toHaveBeenCalledTimes(2);
  expect(recovery.observe()).toBe('running');
});
