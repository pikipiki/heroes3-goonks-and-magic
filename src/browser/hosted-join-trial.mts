import type { HostedRuntime, SocketTrace } from './hosted-connection.mjs'
import type { HostedLobby } from './hosted-lobby.mjs'
import { isPoolToken, type SavedSeat } from './hosted-seats.mjs'

export interface JoinOptions {
  readonly code?: string
  readonly scenario?: string
  readonly remembered?: SavedSeat | undefined
}

export interface JoinTrial {
  readonly attempt: string
  readonly startedAt: number
  readonly scenario: string | undefined
  readonly invitation: string
  readonly runtime: HostedRuntime
  readonly trace: SocketTrace
  remembered: SavedSeat | undefined
  token: string
  opening: boolean
  pooled: boolean
  outcome: string
  sockets: number
}

const reportPatience = 2000
const loadingViews: readonly unknown[] = ['saved', 'join']

export function createTrial(
  { endpoints }: HostedLobby,
  request: Pick<
    JoinTrial,
    'scenario' | 'remembered' | 'token' | 'invitation' | 'runtime'
  >,
): JoinTrial {
  const { poolEndpoint } = endpoints
  const { remembered, invitation, token } = request
  const isPooled =
    remembered?.endpoint === poolEndpoint ||
    invitation ||
    (!remembered && isPoolToken(token))

  return {
    ...request,
    attempt: crypto.randomUUID(),
    startedAt: performance.now(),
    trace: {},
    opening: false,
    pooled: Boolean(poolEndpoint && isPooled),
    outcome: 'request-error',
    sockets: 0,
  }
}

export function showLoading(
  { session, layout, translate }: HostedLobby,
  english: string,
  french: string,
) {
  if (session.disposed || !layout.isConnected) return

  const message = translate(english, french)
  if (!session.loading) {
    session.loading = document.createElement('p')
    session.loading.className = 'hosted-match-loading'
    session.loading.setAttribute('role', 'status')
    layout.prepend(session.loading)
  }

  if (session.loading.textContent !== message)
    session.loading.textContent = message

  if (loadingViews.includes(session.view))
    session.loading.scrollIntoView({ block: 'nearest' })
}

export function removeLoadingNotice({ session }: HostedLobby) {
  session.loading?.remove()
  session.loading = undefined
}

function reportTrial(lobby: HostedLobby, trial: JoinTrial) {
  const { session, endpoints, request, join } = lobby
  const { attempt, outcome, token, trace, sockets } = trial
  const duration = Math.round(performance.now() - trial.startedAt)
  const details = {
    sockets,
    engine: trace.engineState ?? '',
    opened: Number(Boolean(trace.opened)),
  }
  const query = new URLSearchParams({
    attempt,
    result: outcome,
    ms: String(duration),
    sockets: String(details.sockets),
    engine: String(details.engine),
    opened: String(details.opened),
  })
  console.info('Hosted connection', {
    attempt,
    outcome,
    ms: duration,
    ...details,
  })
  if (token)
    session.previousReport = request({
      token,
      options: {
        method: 'POST',
        keepalive: true,
        signal: AbortSignal.timeout(reportPatience),
      },
      knownEndpoint: endpoints.poolEndpoint,
      query: `?${query}`,
    })
      .then(({ response }) => response.text())
      .catch(() => {})

  if (outcome !== 'connected' && join.status.textContent)
    join.status.textContent += ` · Ref. ${attempt.slice(0, 8)}`
}

export function finishTrial(lobby: HostedLobby, trial: JoinTrial) {
  if (trial.pooled) reportTrial(lobby, trial)

  removeLoadingNotice(lobby)
  lobby.session.pending = false
  lobby.render()
}
