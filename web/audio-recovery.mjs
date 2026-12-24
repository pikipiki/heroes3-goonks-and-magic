const gestures = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']
export function configurePlaybackSession(nav) {
  try {
    if (!nav?.audioSession) return false
    if (nav.audioSession.type !== 'playback') nav.audioSession.type = 'playback'
    return true
  } catch {
    return false
  }
}
function disconnectQuietly(node) {
  try {
    node.disconnect()
  } catch {
    return
  }
}
function replaceMixer(context, audio, node) {
  if (typeof node.onaudioprocess !== 'function') return false
  const outputs =
    audio.currentOutputBuffer?.numberOfChannels || node.channelCount || 2
  const replacement = context.createScriptProcessor?.(
    node.bufferSize,
    0,
    outputs,
  )
  if (!replacement) return false
  replacement.onaudioprocess = node.onaudioprocess
  try {
    replacement.connect(context.destination)
  } catch (error) {
    replacement.onaudioprocess = null
    replacement.disconnect()
    throw error
  }
  disconnectQuietly(node)
  node.onaudioprocess = null
  audio.scriptProcessorNode = replacement
  return true
}
export function repairSDLAudio(module, { rebuild = false } = {}) {
  const context = module?.SDL2?.audioContext
  const audio = module?.SDL2?.audio
  const node = audio?.scriptProcessorNode
  if (!node || !context || context.state === 'closed') return false
  try {
    if (!rebuild || !replaceMixer(context, audio, node))
      node.connect(context.destination)
    return true
  } catch {
    return false
  }
}
function contextPhase(context, muted) {
  if (muted) return 'muted'
  if (!context) return 'loading'
  if (context.state === 'running' || context.state === 'closed')
    return context.state
  return 'paused'
}
const isRunning = (context) => context.state === 'running'
function describeError(error) {
  const message =
    typeof error === 'object' && error && 'message' in error && error.message
  return String(message || error)
}
export function createAudioRecovery({
  getContext,
  isMuted,
  onChange = () => {},
  prepareOutput = () => {},
}) {
  let watched = null
  let attempt = 0
  let last = ''
  function report(phase, error = '') {
    const status = phase + error
    if (status === last) return
    last = status
    onChange({ phase, error })
  }
  function observe() {
    const context = getContext()
    if (context !== watched) {
      watched?.removeEventListener?.('statechange', observe)
      watched = context
      context?.addEventListener?.('statechange', observe)
    }
    const phase = contextPhase(context, isMuted())
    report(phase)
    return phase
  }
  function prepareQuietly(repair) {
    try {
      prepareOutput({ repair })
    } catch {
      return
    }
  }
  async function resume({ repair = false } = {}) {
    const context = getContext()
    if (isMuted()) {
      observe()
      return false
    }
    prepareQuietly(repair)
    if (!context || context.state === 'closed') {
      observe()
      return false
    }
    if (isRunning(context)) {
      observe()
      return true
    }
    const token = ++attempt
    try {
      await context.resume()
      if (token === attempt) observe()
      return isRunning(context) && !isMuted()
    } catch (error) {
      if (token === attempt) report('paused', describeError(error))
      return false
    }
  }
  return { observe, resume }
}
export function installAudioRecovery({
  getModule = () => window.Module,
  isMuted,
  onChange,
  doc = document,
  win = window,
}) {
  const audio = createAudioRecovery({
    getContext: () => getModule()?.SDL2?.audioContext,
    isMuted,
    onChange,
    prepareOutput: ({ repair }) => {
      configurePlaybackSession(win.navigator)
      repairSDLAudio(getModule(), { rebuild: repair })
    },
  })
  const resumeOnGesture = () => {
    void audio.resume()
  }
  const resumeWhenVisible = () => {
    if (doc.visibilityState !== 'hidden') resumeOnGesture()
  }
  for (const gesture of gestures)
    doc.addEventListener(gesture, resumeOnGesture, {
      capture: true,
      passive: true,
    })
  doc.addEventListener('visibilitychange', resumeWhenVisible)
  win.addEventListener('pageshow', resumeWhenVisible)
  win.addEventListener('focus', resumeWhenVisible)
  return audio
}
