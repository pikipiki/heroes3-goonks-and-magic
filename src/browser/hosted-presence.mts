import type { HostedLobby, PresenceSummary } from './hosted-lobby.mjs'
import { sameMatch, type SavedSeat } from './hosted-seats.mjs'
import { startWait } from './timed-wait.mjs'

const presenceDelay = 15000

const isPolled = ({ session }: HostedLobby) =>
  session.view === 'saved' || session.view === 'saved-list'

const isSummary = (value: unknown, matchId: string): value is PresenceSummary =>
  typeof value === 'object' &&
  value !== null &&
  'matchId' in value &&
  value.matchId === matchId &&
  'players' in value &&
  Number.isInteger(value.players) &&
  'connectedPlayers' in value &&
  Number.isInteger(value.connectedPlayers)

export function presenceText(
  { summaries, translate, french }: HostedLobby,
  { matchId, players }: SavedSeat,
) {
  const summary = summaries.get(matchId)
  if (!summary) {
    const capacity = Number.isInteger(players)
      ? `${String(players)} ${translate('seats', 'places')} · `
      : ''

    return capacity + translate('Presence unverified', 'Présence non vérifiée')
  }

  const { connectedPlayers, players: total, computerPlayers } = summary
  const connected = `${connectedPlayers}/${total} ${translate('players connected', 'joueurs connectés')}`
  if (!computerPlayers) return connected

  if (!french) return `${connected} · ${computerPlayers} AI`

  return `${connected} · ${computerPlayers} ordinateur${computerPlayers > 1 ? 's' : ''}`
}

export function schedulePresence(lobby: HostedLobby) {
  const { session } = lobby
  session.presenceWait?.cancel()
  if (session.disposed || !isPolled(lobby)) return

  session.presenceWait = startWait(presenceDelay)
  void session.presenceWait.finished.then(() => updateOccupancy(lobby))
}

function dropExpiredSeat(lobby: HostedLobby, seat: SavedSeat) {
  const { session, seats, summaries } = lobby
  seats.forget(seat)
  summaries.delete(seat.matchId)
  if (!sameMatch(session.saved, seat)) return

  session.saved = seats.list()[0]
  if (session.view === 'saved') lobby.showMode('saved-list')
}

function recordSummary(
  { summaries }: HostedLobby,
  { matchId }: SavedSeat,
  summary: unknown,
) {
  if (summary === null) throw new TypeError('Missing match summary')

  if (isSummary(summary, matchId)) summaries.set(matchId, summary)
}

function polledSeats({ session, seats }: HostedLobby) {
  if (session.view !== 'saved') return seats.list()

  return [session.saved].filter((seat) => seat !== undefined)
}

function requestPreview(
  { request }: HostedLobby,
  { token, endpoint }: SavedSeat,
  signal: AbortSignal,
) {
  return request({
    token,
    options: { signal },
    knownEndpoint: endpoint,
    query: '?preview=1',
  })
}

export async function updateOccupancy(lobby: HostedLobby) {
  const { session, endpoints, summaries } = lobby
  if (session.disposed || session.polling || !isPolled(lobby)) return

  if (session.pending) {
    schedulePresence(lobby)

    return
  }

  session.polling = true
  const { signal } = session.background

  const isStopped = () => signal.aborted || session.disposed

  try {
    for (const seat of polledSeats(lobby)) {
      if (isStopped() || !isPolled(lobby)) return

      if (seat.endpoint !== endpoints.poolEndpoint) continue

      try {
        const { response } = await requestPreview(lobby, seat, signal)
        if (isStopped()) return

        if (response.status === 401) dropExpiredSeat(lobby, seat)
        else if (response.ok) recordSummary(lobby, seat, await response.json())
        else summaries.delete(seat.matchId)
      } catch {
        if (!signal.aborted) summaries.delete(seat.matchId)
      }

      if (!session.disposed) lobby.render()
    }
  } finally {
    session.polling = false
    schedulePresence(lobby)
  }
}
