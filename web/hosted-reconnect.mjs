import { seatReplacedCode, watchHostedLink } from './hosted-link.mjs'
import {
  connectHostedMatch,
  hostedDestination,
} from './hosted-match-connection.mjs'
import { createReconnectNotice } from './hosted-reconnect-notice.mjs'

const retryDelays = [1000, 2000, 4000, 8000, 15_000]
const longestRecovery = 600_000
const steadyLink = 30_000
const answerLimit = 55_000
const refusedAccess = 401
const battleLimit = 5000

export const explainsReplacement = ({ replacedCode }) =>
  replacedCode === seatReplacedCode

const engineIsFree = () => window.goonkGameMenuState?.native?.sessionState === 0

function untilFree(signal) {
  return new Promise((resolve) => {
    const listening = new AbortController()
    const check = () => {
      if (!signal.aborted && !engineIsFree()) return
      listening.abort()
      resolve()
    }
    const options = { signal: listening.signal }
    window.addEventListener('goonk-state', () => queueMicrotask(check), options)
    signal.addEventListener('abort', check, options)
    check()
  })
}

function pause(duration, signal) {
  return new Promise((resolve) => {
    const listening = new AbortController()
    const finish = () => {
      listening.abort()
      resolve()
    }
    const options = { signal: listening.signal }
    AbortSignal.timeout(duration).addEventListener('abort', finish, options)
    signal.addEventListener('abort', finish, options)
    window.addEventListener('online', finish, options)
    document.addEventListener(
      'visibilitychange',
      () => document.hidden || finish(),
      options,
    )
  })
}

async function askRelay({ endpoint, token }, attempt) {
  const url = new URL(endpoint)
  url.searchParams.set('attempt', attempt)
  const response = await fetch(url, {
    credentials: 'omit',
    redirect: 'error',
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(answerLimit),
  })
  if (response.status === refusedAccess) return { phase: 'expired' }
  if (!response.ok) return { phase: 'waiting' }
  const answer = await response.json()
  if (answer.poolStatus === 'busy') return { phase: 'busy' }
  return { phase: answer.playable === true ? 'ready' : 'starting', answer }
}

class HostedRecovery {
  constructor({ runtime, seat, explained, language }) {
    Object.assign(this, { runtime, seat, explained })
    this.attempts = 0
    this.unconfirmed = false
    this.work = new AbortController()
    this.notice = createReconnectNotice(language, {
      resume: () => void this.recover(),
      close: () => this.dismiss(),
      stop: () => this.stop(),
    })
  }

  follow(socket) {
    this.connectedAt = Date.now()
    if (socket)
      this.link = watchHostedLink(socket, (loss) => void this.lose(loss))
  }

  stop() {
    this.work.abort()
    this.link?.stop()
    this.dismiss()
  }

  async lose({ code, local, unconfirmed }) {
    window.dispatchEvent(new Event('goonk-hosted-link-lost'))
    this.dismiss()
    this.unconfirmed ||= unconfirmed
    if (Date.now() - this.connectedAt >= steadyLink) this.attempts = 0
    if (code === seatReplacedCode) await this.ask('replaced')
    else if (local || this.explained) await this.recover()
    else await this.ask('lost')
  }

  async ask(kind) {
    const { signal } = this.work
    await untilFree(signal)
    if (!signal.aborted) this.notice.show(kind)
  }

  async recover() {
    const { signal } = this.work
    const deadline = Date.now() + longestRecovery
    await untilFree(signal)
    if (!signal.aborted) this.notice.show('waiting')
    while (!signal.aborted) {
      const phase = await this.attempt(signal)
      if (signal.aborted) return
      if (phase === 'connected') return this.finish()
      if (phase === 'expired') return this.notice.show('expired')
      if (Date.now() >= deadline) return this.notice.show('lost')
      this.notice.show(navigator.onLine ? phase : 'offline')
      const step = Math.min(this.attempts++, retryDelays.length - 1)
      await pause(retryDelays[step], signal)
    }
  }

  finish() {
    if (this.unconfirmed) this.notice.show('check')
    else {
      this.notice.close()
      this.explainBattle()
    }
    this.unconfirmed = false
  }

  dismiss() {
    this.watching?.abort()
    this.notice.close()
  }

  explainBattle() {
    this.watching = new AbortController()
    const { notice, watching } = this
    const limit = AbortSignal.timeout(battleLimit)
    let explained = false
    const update = ({ detail: { mode, canAct } }) => {
      const catchingUp = mode === 'battle' && !canAct
      if (catchingUp && !explained) notice.show('battle')
      explained ||= catchingUp
      if (catchingUp || (!explained && mode !== 'battle' && !limit.aborted))
        return
      this.dismiss()
    }
    window.addEventListener('goonk-state', update, { signal: watching.signal })
  }

  async attempt(signal) {
    const attempt = crypto.randomUUID()
    const trace = {}
    try {
      await untilFree(signal)
      const { phase, answer } = await askRelay(this.seat, attempt)
      if (phase !== 'ready' || signal.aborted) return phase
      const { endpoint, matchId, token } = this.seat
      this.explained = explainsReplacement(answer)
      this.follow(
        await connectHostedMatch(
          this.runtime,
          hostedDestination(endpoint, matchId, attempt),
          token,
          () => this.notice.show('loading'),
          trace,
          signal,
        ),
      )
      return 'connected'
    } catch {
      return trace.opened ? 'refused' : 'waiting'
    }
  }
}

let followed

export function followHostedMatch(session, socket) {
  followed?.stop()
  followed = new HostedRecovery(session)
  followed.follow(socket)
  followed.explainBattle()
  return followed
}
