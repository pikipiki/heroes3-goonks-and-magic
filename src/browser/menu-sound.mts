import { installAudioRecovery } from './audio-recovery.mjs'
import { gameOrders } from './engine/game-orders.mjs'
import type { SendOrder } from './engine/order-codes.mjs'

export interface MenuSound {
  readonly muted: boolean
  readonly pending: boolean | null
  readonly ready: boolean
  readonly phase: string
}

export type SoundNews =
  'soundBlocked' | 'soundMuted' | 'soundRequested' | 'soundRestored'

export interface MenuSoundControl {
  readonly read: () => MenuSound
  readonly observe: (engineMuted: boolean | undefined) => void
  readonly toggle: () => void
}

export interface MenuSoundOptions {
  readonly send: SendOrder
  readonly onChange: (news?: SoundNews) => void
}

const MUTED_KEY = 'heroes-goonk.audio-muted'

function startsMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_KEY) === 'true'
  } catch {
    return false
  }
}

function rememberMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTED_KEY, String(muted))
  } catch {
    return
  }
}

function settleSound(
  sound: MenuSound,
  engineMuted: boolean | undefined,
): MenuSound {
  if (sound.pending !== null) {
    return engineMuted === sound.pending ? { ...sound, pending: null } : sound
  }

  return { ...sound, muted: engineMuted ?? sound.muted }
}

export function createMenuSound({
  send,
  onChange,
}: MenuSoundOptions): MenuSoundControl {
  let sound: MenuSound = {
    muted: startsMuted(),
    pending: null,
    ready: false,
    phase: 'loading',
  }

  function read(): MenuSound {
    return sound
  }

  function isMuted(): boolean {
    return sound.muted
  }

  function changePhase({ phase }: Pick<MenuSound, 'phase'>): void {
    sound = { ...sound, phase }
    onChange()
  }

  const audio = installAudioRecovery({ isMuted, onChange: changePhase })

  function start(): void {
    sound = { ...sound, ready: true, pending: sound.muted || null }

    if (sound.muted) {
      gameOrders.setSoundMuted(send, true)
    }
  }

  function observe(engineMuted: boolean | undefined): void {
    if (sound.ready) {
      sound = settleSound(sound, engineMuted)
    } else {
      start()
    }

    audio.observe()
  }

  async function resume(): Promise<void> {
    const running = await audio.resume({ repair: true })

    if (sound.muted) {
      return
    }

    if (running) {
      gameOrders.playSoundSample(send)
    }

    onChange(running ? 'soundRestored' : 'soundBlocked')
  }

  function toggle(): void {
    const muted = !sound.muted

    sound = { ...sound, muted, pending: muted }
    rememberMuted(muted)
    gameOrders.setSoundMuted(send, muted)

    if (!muted) {
      void resume()
    }

    audio.observe()
    onChange(muted ? 'soundMuted' : 'soundRequested')
  }

  return { read, observe, toggle }
}
