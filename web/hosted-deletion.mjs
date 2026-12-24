import { restartBackground } from './hosted-lobby.mjs'
import { requestHostedMatch } from './hosted-match-request.mjs'
import { updateOccupancy } from './hosted-presence.mjs'
const hasError = (value) => value !== null && value !== undefined
function setPending(lobby, pending) {
  lobby.session.pending = pending
  lobby.deletion.setBusy(pending)
}
function confirmDeletion(lobby, target) {
  const { session, seats, summaries, deletion, join, translate } = lobby
  seats.forget(target)
  summaries.delete(target.matchId)
  session.saved = seats.list()[0]
  deletion.dialog.close()
  lobby.showMode('saved-list')
  join.status.textContent = translate(
    'Game deleted from server.',
    'Partie supprimée du serveur.',
  )
}
function refusal({ translate }, error, status) {
  if (error === 'players-connected')
    return translate(
      'A player is connected. The game has been kept.',
      'Un joueur est connecté. La partie a été conservée.',
    )
  return status === 403
    ? translate(
        'Only the creator can delete this game.',
        'Seul le créateur peut supprimer cette partie.',
      )
    : translate(
        'The game could not be deleted. Try again.',
        'La suppression n’a pas abouti. Réessaie.',
      )
}
export function askDeletion({ session, actions, deletion }) {
  const { saved } = session
  if (actions.remove.disabled || !saved) return
  session.deleteTarget = { ...saved }
  deletion.name.textContent = saved.name || `#${saved.matchId.slice(0, 6)}`
  deletion.dialog.showModal()
}
export async function deleteSelected(lobby) {
  const { session, deletion, join, translate } = lobby
  const target = session.deleteTarget
  if (session.pending || !target) return
  setPending(lobby, true)
  session.presenceWait?.cancel()
  restartBackground(lobby)
  lobby.render()
  try {
    const url = new URL(`/hosted/matches/${target.matchId}`, target.endpoint)
    const response = await requestHostedMatch(url, {
      method: 'DELETE',
      credentials: 'omit',
      redirect: 'error',
      headers: { Authorization: `Bearer ${target.token}` },
    })
    const result = response.ok ? {} : await response.json().catch(() => ({}))
    if (!hasError(result)) throw new TypeError('Missing deletion response')
    const missing =
      response.status === 404 && result.error === 'match-not-found'
    if (response.ok || missing) confirmDeletion(lobby, target)
    else {
      deletion.dialog.close()
      join.status.textContent = refusal(lobby, result.error, response.status)
    }
  } catch {
    deletion.dialog.close()
    join.status.textContent = translate(
      'Could not confirm deletion. Try again.',
      'Impossible de confirmer la suppression. Réessaie.',
    )
  } finally {
    setPending(lobby, false)
    lobby.render()
    if (join.status.textContent && join.status.isConnected)
      join.status.scrollIntoView({ block: 'nearest' })
    void updateOccupancy(lobby)
  }
}
