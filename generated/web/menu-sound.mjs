import { installAudioRecovery } from './audio-recovery.mjs'
import { gameOrders } from './engine/game-orders.mjs'
const MUTED_KEY = 'heroes-goonk.audio-muted'
function startsMuted() {
  try {
    return localStorage.getItem(MUTED_KEY) === 'true'
  } catch {
    return false
  }
}
function rememberMuted(muted) {
  try {
    localStorage.setItem(MUTED_KEY, String(muted))
  } catch {
    return
  }
}
function settleSound(sound, engineMuted) {
  if (sound.pending !== null) {
    return engineMuted === sound.pending ? { ...sound, pending: null } : sound
  }
  return { ...sound, muted: engineMuted ?? sound.muted }
}
export function createMenuSound({ send, onChange }) {
  let sound = {
    muted: startsMuted(),
    pending: null,
    ready: false,
    phase: 'loading',
  }
  function read() {
    return sound
  }
  function isMuted() {
    return sound.muted
  }
  function changePhase({ phase }) {
    sound = { ...sound, phase }
    onChange()
  }
  const audio = installAudioRecovery({ isMuted, onChange: changePhase })
  function start() {
    sound = { ...sound, ready: true, pending: sound.muted || null }
    if (sound.muted) {
      gameOrders.setSoundMuted(send, true)
    }
  }
  function observe(engineMuted) {
    if (sound.ready) {
      sound = settleSound(sound, engineMuted)
    } else {
      start()
    }
    audio.observe()
  }
  async function resume() {
    const running = await audio.resume({ repair: true })
    if (sound.muted) {
      return
    }
    if (running) {
      gameOrders.playSoundSample(send)
    }
    onChange(running ? 'soundRestored' : 'soundBlocked')
  }
  function toggle() {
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
