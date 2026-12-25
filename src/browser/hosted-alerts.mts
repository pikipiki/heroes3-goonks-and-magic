import { claimInvitation } from './hosted-claim.mjs'
import {
  alertSeat,
  codeHint,
  inviteCode,
  sameAlertSeat,
  showActionStatus,
  type AlertsState,
  type HostedLobby,
} from './hosted-lobby.mjs'
import { isMatchId } from './hosted-seats.mjs'

interface AlertsAnswer {
  readonly matchId: string
  readonly alertsEnabled: boolean
}

export interface AlertDevice {
  readonly key: Uint8Array<ArrayBuffer>
  readonly language: () => string
  manager?: PushManager | undefined
}

export const findServiceWorker = (): ServiceWorkerContainer | undefined =>
  navigator.serviceWorker

const isAlertsAnswer = (value: unknown): value is AlertsAnswer =>
  typeof value === 'object' &&
  value !== null &&
  'matchId' in value &&
  isMatchId(value.matchId) &&
  'alertsEnabled' in value &&
  typeof value.alertsEnabled === 'boolean'

export function decodeKey(publicKey: string) {
  const text = atob(publicKey.replace(/-/g, '+').replace(/_/g, '/'))

  return Uint8Array.from(text, (character) => character.charCodeAt(0))
}

export function watchDevice(device: AlertDevice) {
  const serviceWorker = findServiceWorker()
  serviceWorker
    ?.getRegistration()
    .then((registration) => {
      if (registration?.active) device.manager = registration.pushManager
    })
    .catch(() => {})
  void serviceWorker?.ready.then((registration) => {
    device.manager = registration.pushManager
  })
}

export async function refreshAlerts(lobby: HostedLobby) {
  const { session } = lobby
  if (session.pending) return

  const seat = alertSeat(lobby)
  const state: AlertsState = { ...seat, checking: Boolean(seat.token) }
  session.alerts = state
  lobby.render()
  if (!seat.token) return

  try {
    const { response, target } = await lobby.request({
      token: seat.token,
      options: { signal: session.background.signal },
      knownEndpoint: seat.endpoint,
      query: '?alerts=1',
    })
    if (!response.ok) return

    const answer: unknown = await response.json()
    if (!isAlertsAnswer(answer)) return

    if (seat.matchId && seat.matchId !== answer.matchId) return

    state.enabled = answer.alertsEnabled
    state.target = target
  } catch {
  } finally {
    state.checking = false
    if (session.alerts === state && lobby.layout.isConnected) lobby.render()
  }
}

async function checkAlerts(lobby: HostedLobby) {
  const { session, translate } = lobby
  const seat = alertSeat(lobby)
  lobby.join.status.textContent = ''
  await refreshAlerts(lobby)
  const { alerts } = session
  if (!lobby.layout.isConnected || !sameAlertSeat(alerts, seat)) return

  if (alerts.enabled === undefined)
    showActionStatus(
      lobby,
      translate(
        'The server could not confirm the alert status. Try again.',
        'Le serveur n’a pas confirmé l’état des alertes. Réessaie.',
      ),
    )
  else if (!alerts.enabled)
    showActionStatus(
      lobby,
      translate(
        'Tap Turn alerts to switch them on.',
        'Appuie sur Alertes de tour pour les activer.',
      ),
    )
}

async function claimForAlerts(lobby: HostedLobby) {
  const { session, join, translate } = lobby
  const invitation = inviteCode(lobby)
  join.input.blur()
  if (!invitation) {
    showActionStatus(lobby, codeHint(lobby))

    return
  }

  session.pending = true
  lobby.render()

  const showChecking = () =>
    showActionStatus(
      lobby,
      translate(
        'Checking the invitation code…',
        'Vérification du code d’invitation…',
      ),
    )

  showChecking()
  let claimed = false
  const attempt = crypto.randomUUID()
  try {
    claimed = await claimInvitation(lobby, invitation, attempt, showChecking)
  } catch {
    showActionStatus(
      lobby,
      translate(
        'Could not verify the code. Try again.',
        'Impossible de vérifier le code. Réessaie.',
      ),
    )
  } finally {
    if (!claimed && join.status.textContent)
      join.status.textContent += ` · Ref. ${attempt.slice(0, 8)}`

    session.pending = false
    lobby.render()
  }

  if (claimed) await checkAlerts(lobby)
}

function readPermission() {
  const { Notification: api }: { Notification?: typeof Notification } =
    globalThis

  return api?.permission
}

function unavailableReason(
  { translate }: HostedLobby,
  manager: Partial<PushManager> | undefined,
) {
  if (!manager?.subscribe)
    return translate(
      'Notifications are unavailable here. Open the game in Chrome on Android, or from the Home Screen on iPhone.',
      'Les notifications ne sont pas disponibles ici. Ouvre le jeu dans Chrome sur Android, ou depuis l’écran d’accueil sur iPhone.',
    )

  return readPermission() === 'denied'
    ? translate(
        'Allow notifications for this site in your browser settings.',
        'Autorise les notifications de ce site dans les réglages du navigateur.',
      )
    : ''
}

function sendAlerts(
  { request }: HostedLobby,
  { token = '', target }: AlertsState,
  language: () => string,
  subscription: PushSubscription | undefined,
) {
  return request({
    token,
    options: {
      method: subscription ? 'PUT' : 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      ...(subscription && {
        body: JSON.stringify({
          subscription: subscription.toJSON(),
          language: language(),
        }),
      }),
    },
    knownEndpoint: target,
  })
}

async function switchAlerts(
  lobby: HostedLobby,
  device: AlertDevice,
  current: AlertsState,
) {
  const { session, translate } = lobby
  const { status, input } = lobby.join
  const enabled = !current.enabled
  session.pending = true
  input.blur()
  lobby.render()
  try {
    if (enabled) {
      if (!device.manager) {
        const registration = await findServiceWorker()?.getRegistration()
        if (registration?.active) device.manager = registration.pushManager
      }

      const reason = unavailableReason(lobby, device.manager)
      if (reason) {
        status.textContent = reason

        return
      }
    }

    const subscription = enabled
      ? await device.manager?.subscribe({
          userVisibleOnly: true,
          applicationServerKey: device.key,
        })
      : undefined
    const { response } = await sendAlerts(
      lobby,
      current,
      device.language,
      subscription,
    )
    if (!response.ok) throw new Error('Registration rejected.')

    current.enabled = enabled
    status.textContent = enabled
      ? translate(
          'Alerts enabled for this seat.',
          'Alertes activées pour cette place.',
        )
      : translate(
          'Alerts disabled for this seat.',
          'Alertes désactivées pour cette place.',
        )
  } catch {
    status.textContent = translate(
      'Check the seat code, connection and notification permission.',
      'Vérifie le code, la connexion et l’autorisation des notifications.',
    )
  } finally {
    session.pending = false
    lobby.render()
  }
}

export function toggleAlerts(lobby: HostedLobby, device: AlertDevice) {
  const { session } = lobby
  if (session.pending) return

  const seat = alertSeat(lobby)
  const current = session.alerts
  const isCurrent = sameAlertSeat(current, seat)
  if (current.checking && isCurrent)
    lobby.actions.alerts.status.scrollIntoView({ block: 'nearest' })
  else if (!seat.token) void claimForAlerts(lobby)
  else if (!isCurrent || current.enabled === undefined) void checkAlerts(lobby)
  else void switchAlerts(lobby, device, current)
}
