interface PlaybackNavigator {
  readonly audioSession?: { type: string }
}

interface MixerNode {
  readonly bufferSize: number
  readonly channelCount: number
  onaudioprocess: ScriptProcessorNode['onaudioprocess']
  readonly connect: (destination: AudioNode) => unknown
  readonly disconnect: () => void
}

interface SDLContext {
  readonly state: string
  readonly destination: AudioNode
  readonly createScriptProcessor?: (
    bufferSize: number,
    inputs: number,
    outputs: number,
  ) => MixerNode
  readonly resume: () => Promise<void>
  readonly addEventListener?: (name: string, listener: () => void) => void
  readonly removeEventListener?: (name: string, listener: () => void) => void
}

interface SDLAudio {
  scriptProcessorNode?: MixerNode
  readonly currentOutputBuffer?: { readonly numberOfChannels?: number }
}

export interface AudioModule {
  readonly SDL2?: {
    readonly audioContext?: SDLContext
    readonly audio?: SDLAudio
  }
}

interface RepairOptions {
  readonly repair?: boolean
}

interface AudioStatus {
  readonly phase: string
  readonly error: string
}

interface RecoveryOptions {
  readonly getContext: () => SDLContext | null | undefined
  readonly isMuted: () => boolean
  readonly onChange?: ((status: AudioStatus) => void) | undefined
  readonly prepareOutput?: (options: Required<RepairOptions>) => void
}

interface InstallOptions extends Pick<RecoveryOptions, 'isMuted' | 'onChange'> {
  readonly getModule?: () => AudioModule | null | undefined
  readonly doc?: Pick<Document, 'addEventListener' | 'visibilityState'>
  readonly win?: Pick<Window, 'addEventListener'> & {
    readonly navigator?: PlaybackNavigator
  }
}

const gestures = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']

export function configurePlaybackSession(nav?: PlaybackNavigator | null) {
  try {
    if (!nav?.audioSession) return false

    if (nav.audioSession.type !== 'playback') nav.audioSession.type = 'playback'

    return true
  } catch {
    return false
  }
}

function disconnectQuietly(node: MixerNode) {
  try {
    node.disconnect()
  } catch {
    return
  }
}

function replaceMixer(context: SDLContext, audio: SDLAudio, node: MixerNode) {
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

export function repairSDLAudio(
  module?: AudioModule | null,
  { rebuild = false }: { readonly rebuild?: boolean } = {},
) {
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

function contextPhase(context: SDLContext | null | undefined, muted: boolean) {
  if (muted) return 'muted'

  if (!context) return 'loading'

  if (context.state === 'running' || context.state === 'closed')
    return context.state

  return 'paused'
}

const isRunning = (context: SDLContext) => context.state === 'running'

function describeError(error: unknown) {
  const message =
    typeof error === 'object' && error && 'message' in error && error.message

  return String(message || error)
}

export function createAudioRecovery({
  getContext,
  isMuted,
  onChange = () => {},
  prepareOutput = () => {},
}: RecoveryOptions) {
  let watched: SDLContext | null | undefined = null
  let attempt = 0
  let last = ''

  function report(phase: string, error = '') {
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

  function prepareQuietly(repair: boolean) {
    try {
      prepareOutput({ repair })
    } catch {
      return
    }
  }

  async function resume({ repair = false }: RepairOptions = {}) {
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
}: InstallOptions) {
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
