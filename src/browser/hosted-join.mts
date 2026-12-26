import { claimInvitation } from './hosted-claim.mjs'
import {
  canJoinHostedMatch,
  connectHostedMatch,
  readEngineState,
} from './hosted-connection.mjs'
import { acceptAccess, isStarting, readAccess } from './hosted-join-access.mjs'
import { readHostedJoinCode } from './hosted-join-code.mjs'
import {
  createTrial,
  finishTrial,
  removeLoadingNotice,
  showLoading,
  type JoinOptions,
  type JoinTrial,
} from './hosted-join-trial.mjs'
import {
  codeHint,
  restartBackground,
  showActionStatus,
  type HostedLobby,
} from './hosted-lobby.mjs'
import { removeScenarioControls } from './hosted-scenario-controls.mjs'
import { normalizeSeatCode, type ClaimedSeat } from './hosted-seats.mjs'
import { required } from './required-value.mjs'
import { startWait } from './timed-wait.mjs'

const startupPatience = 90000
const startupDelay = 1500
const retryPatience = 5000
const retryDelay = 250
const disconnectionDelay = 1000

const pause = (duration: number) => startWait(duration).finished

function sendScenario({ request, endpoints }: HostedLobby, trial: JoinTrial) {
  return request({
    token: trial.token,
    options: {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenario: trial.scenario }),
    },
    knownEndpoint: trial.remembered?.endpoint ?? endpoints.endpoint,
  })
}

function confirmScenario(lobby: HostedLobby) {
  const { session, container, join, translate } = lobby
  const { status } = join
  removeScenarioControls(lobby)
  removeLoadingNotice(lobby)
  const receipt = translate(
    'The server is starting the scenario. Try joining again in a moment.',
    'Le serveur démarre le scénario. Réessaie de rejoindre dans un instant.',
  )
  status.textContent = receipt
  requestAnimationFrame(() => {
    if (session.disposed || !status.isConnected) return

    if (!status.textContent.startsWith(receipt)) return

    const overflow =
      status.getBoundingClientRect().bottom -
      container.getBoundingClientRect().bottom
    if (overflow > 0) container.scrollTop += overflow
  })
}

function reportSlowServer({ join, translate }: HostedLobby, trial: JoinTrial) {
  trial.outcome = 'server-timeout'
  join.status.textContent = translate(
    'The server is taking too long to start the match. Try again shortly.',
    'Le serveur met trop de temps à démarrer la partie. Réessaie dans un instant.',
  )
}

function prepareConnection(
  lobby: HostedLobby,
  trial: JoinTrial,
  { endpoint, matchId }: ClaimedSeat,
) {
  const destination = new URL(`/hosted/game/${matchId}`, endpoint)
  destination.protocol = destination.protocol === 'https:' ? 'wss:' : 'ws:'
  if (trial.pooled) destination.searchParams.set('attempt', trial.attempt)

  trial.opening = true
  showLoading(lobby, 'Connecting to the match…', 'Connexion à la partie…')

  return () => {
    trial.sockets++
    trial.trace.engineState = readEngineState()

    return connectHostedMatch({
      runtime: trial.runtime,
      destination,
      token: trial.token,
      trace: trial.trace,
      onLoading: () =>
        showLoading(lobby, 'Loading the match…', 'Chargement de la partie…'),
    })
  }
}

function enterMatch(lobby: HostedLobby, trial: JoinTrial, seat: ClaimedSeat) {
  trial.outcome = 'connected'
  lobby.session.saved = lobby.seats.remember(seat)
  const gameURL = new URL(location.href)
  gameURL.searchParams.set('match', seat.matchId)
  try {
    history.replaceState(history.state, '', gameURL)
  } catch {}

  lobby.join.clearCode()
  lobby.onJoining()
}

function explainFailure(
  { join, layout, translate }: HostedLobby,
  { opening }: JoinTrial,
) {
  join.status.textContent = opening
    ? translate(
        'The game connection was interrupted. Try again.',
        'La connexion à la partie a été interrompue. Réessaie.',
      )
    : translate(
        'Match unavailable. Check your code and try again.',
        'Partie indisponible. Vérifie le code et réessaie.',
      )
  if (layout.isConnected) join.status.scrollIntoView({ block: 'nearest' })
}

const readCause = (error: unknown) =>
  error instanceof Error && typeof error.cause === 'string'
    ? error.cause
    : 'engine-error'

function requestAccess(
  { request }: HostedLobby,
  { token, attempt }: JoinTrial,
  knownEndpoint: string | undefined,
  onWait?: () => void,
) {
  return request({
    token,
    knownEndpoint,
    attempt,
    ...(onWait && { onWait }),
  })
}

const showServerWait = (lobby: HostedLobby) =>
  showLoading(
    lobby,
    'Waiting for the dedicated server…',
    'En attente du serveur dédié…',
  )

const showStarting = (lobby: HostedLobby) =>
  showLoading(
    lobby,
    'Starting the dedicated match…',
    'Démarrage de la partie dédiée…',
  )

const showRetry = (lobby: HostedLobby) =>
  showLoading(
    lobby,
    'Retrying the connection…',
    'Nouvelle tentative de connexion…',
  )

async function runTrial(lobby: HostedLobby, trial: JoinTrial) {
  const { session, layout, endpoints } = lobby
  const { invitation, attempt } = trial

  const onWait = () => showServerWait(lobby)

  try {
    await session.previousReport
    if (trial.scenario) {
      const { response } = await sendScenario(lobby, trial)
      if (!response.ok) throw new Error('Scenario rejected.')

      confirmScenario(lobby)

      return
    }

    if (invitation) {
      if (!(await claimInvitation(lobby, invitation, attempt, onWait))) return

      trial.remembered = required(session.saved, 'claimed seat')
      trial.token = trial.remembered.token
    }

    const known = trial.remembered?.endpoint
    let result = await requestAccess(lobby, trial, known, onWait)
    trial.pooled = result.target === endpoints.poolEndpoint
    let access = result.response.ok
      ? readAccess(await result.response.json())
      : null
    const startupDeadline = Date.now() + startupPatience
    while (isStarting(lobby, result, access)) {
      if (Date.now() >= startupDeadline) {
        reportSlowServer(lobby, trial)

        return
      }

      showStarting(lobby)
      await pause(startupDelay)
      if (!layout.isConnected) return

      result = await requestAccess(lobby, trial, result.target)
      access = result.response.ok
        ? readAccess(await result.response.json())
        : null
    }

    if (!layout.isConnected) return

    const seat = acceptAccess(lobby, trial, result, access)
    if (!seat) return

    const connect = prepareConnection(lobby, trial, seat)
    try {
      await connect()
    } catch (error) {
      showRetry(lobby)
      const retryDeadline = performance.now() + retryPatience
      do {
        await pause(retryDelay)
        if (!layout.isConnected) return
      } while (readEngineState() !== 0 && performance.now() < retryDeadline)

      if (readEngineState() !== 0) throw error

      await connect()
    }

    enterMatch(lobby, trial, seat)
  } catch (error) {
    if (trial.opening) {
      trial.outcome = readCause(error)
      if (Number(readEngineState()) > 0) await pause(disconnectionDelay)
    }

    explainFailure(lobby, trial)
  } finally {
    finishTrial(lobby, trial)
  }
}

export async function joinMatch(
  lobby: HostedLobby,
  { scenario, remembered, code }: JoinOptions = {},
): Promise<void> {
  const { session, join, translate, endpoints } = lobby
  const value = code ?? join.readCode()
  const enteredCode = remembered
    ? null
    : readHostedJoinCode(value, {
        kind: session.codeKind,
        poolAvailable: Boolean(endpoints.poolEndpoint),
      })
  const typedToken = enteredCode?.kind === 'personal' ? enteredCode.token : ''
  const token = remembered ? normalizeSeatCode(remembered.token) : typedToken
  const invitation = enteredCode?.kind === 'invite' ? enteredCode.code : ''
  const runtime = window.Module
  if (session.pending || (scenario && session.scenario?.start.disabled)) return

  if (!token && !invitation) {
    join.blurCode()
    showActionStatus(lobby, codeHint(lobby, value))

    return
  }

  if (!canJoinHostedMatch(runtime)) {
    showActionStatus(
      lobby,
      translate(
        'The game is still loading. Try again in a moment.',
        'Le jeu se charge encore. Réessaie dans un instant.',
      ),
    )

    return
  }

  join.blurCode()
  session.pending = true
  restartBackground(lobby)
  join.status.textContent = ''
  showLoading(lobby, 'Checking access…', 'Vérification de l’accès…')
  lobby.render()
  const request = { scenario, remembered, token, invitation, runtime }
  await runTrial(lobby, createTrial(lobby, request))
}
