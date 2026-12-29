import type { NotificationWords, ResolveWorkerUrl } from './site.types.mts'

const NOTIFICATION_PAYLOAD = 'data'
const NOTIFICATION_TAG = 'heroes-goonk-online-turn'
const HOSTED_MATCH = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/
const ENCOUNTER = 'goonk.encounter-waiting.v1'
const TURN_STARTED = 'goonk.turn-started.v1'
const GAME_PAGE = 'game.html'
const GAME_ICON = 'dosvcmi.png'
declare const GOONK_WORKER_NOTIFICATION_WORDS: {
  readonly fr: NotificationWords
  readonly en: NotificationWords
}

function notificationTag(match: string | null): string {
  return match ? NOTIFICATION_TAG + ':' + match : NOTIFICATION_TAG
}

function hostedMatch(match: unknown): string | null {
  const matches = typeof match === 'string' && HOSTED_MATCH.test(match)

  return matches ? match : null
}

function pushDocument(event: PushEvent): unknown {
  try {
    return event.data?.json()
  } catch {
    return null
  }
}

function notificationWords(message: object): NotificationWords {
  const french = 'language' in message && message.language === 'fr'

  return french
    ? GOONK_WORKER_NOTIFICATION_WORDS.fr
    : GOONK_WORKER_NOTIFICATION_WORDS.en
}

async function focusGame(
  worker: ServiceWorkerGlobalScope,
  target: URL,
  match: string | null,
): Promise<void> {
  const windows = await worker.clients.matchAll({
    type: 'window',
    includeUncontrolled: true,
  })

  function sameGame(client: WindowClient): boolean {
    const address = new URL(client.url)
    const sameMatch = !match || address.searchParams.get('match') === match

    return address.pathname === target.pathname && sameMatch
  }

  const game = windows.find(sameGame)
  if (game) {
    await game.focus()
  } else {
    await worker.clients.openWindow(target.href)
  }
}

export function registerNotifications(
  worker: ServiceWorkerGlobalScope,
  fileUrl: ResolveWorkerUrl,
): void {
  function showTurn(event: PushEvent): void {
    const message = pushDocument(event)
    const isDocument = message && typeof message === 'object'
    if (!isDocument || !('type' in message)) {
      return
    }

    const encounter = message.type === ENCOUNTER
    if (!encounter && message.type !== TURN_STARTED) {
      return
    }

    const match = 'matchId' in message ? hostedMatch(message.matchId) : null
    const words = notificationWords(message)
    const options: NotificationOptions = {
      body: encounter ? words.encounter : words.turn,
      icon: fileUrl(GAME_ICON).href,
      tag: notificationTag(match),
      ...(match ? { [NOTIFICATION_PAYLOAD]: { match } } : {}),
    }

    event.waitUntil(worker.registration.showNotification(words.title, options))
  }

  function openTurn(event: NotificationEvent): void {
    const { notification } = event
    const payload: unknown = notification[NOTIFICATION_PAYLOAD]
    const canReadMatch = payload && typeof payload === 'object'
    const hasMatch = canReadMatch && 'match' in payload
    const match = hasMatch ? hostedMatch(payload.match) : null
    if (notification.tag !== notificationTag(match)) {
      return
    }

    notification.close()
    const target = fileUrl(GAME_PAGE)
    if (match) {
      target.searchParams.set('match', match)
    }

    event.waitUntil(focusGame(worker, target, match))
  }

  worker.addEventListener('push', showTurn)
  worker.addEventListener('notificationclick', openTurn)
}
