const isAnswer = (value) => typeof value === 'object' && value !== null
export async function readMatchAnswer(response) {
  const answer = await response.json().catch(() => ({}))
  return isAnswer(answer) ? answer : {}
}
const isCodeList = (value) => Array.isArray(value)
export function readInvitations({ hostToken, roomCode, codes }) {
  const token = hostToken ?? codes?.[0]?.code
  const invited = roomCode ? [{ code: roomCode }] : codes
  if (!token || !isCodeList(invited)) throw new Error('Invalid match response.')
  return { token, invited: invited.filter(({ code }) => code !== token) }
}
export function refusalMessage({ error }, translate) {
  if (error === 'full')
    return translate(
      'All dedicated slots are in use.',
      'Toutes les places de sauvegarde dédiées sont occupées.',
    )
  if (error === 'rate-limit')
    return translate(
      'Too many matches were created recently. Try again later.',
      'Trop de parties ont été créées récemment. Réessaie plus tard.',
    )
  return creationFailure(translate)
}
export const creationFailure = (translate) =>
  translate(
    'Could not create the match. Try again.',
    'La création a échoué. Réessaie.',
  )
export function readyMessage({ roomCode }, humans, translate) {
  if (humans === 1)
    return translate(
      'Your game is ready to launch.',
      'Ta partie est prête à être lancée.',
    )
  return roomCode
    ? translate(
        'Share this code with your guests and launch the game so they can join.',
        'Partage ce code avec tes invités et lance la partie pour qu’ils puissent rejoindre.',
      )
    : translate(
        'Share each invitation code with its player, then launch the game.',
        'Partage son code avec chaque joueur, puis lance la partie.',
      )
}
