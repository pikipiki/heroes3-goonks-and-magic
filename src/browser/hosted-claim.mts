import type { HostTranslate, MatchAnswer } from './hosted-match-answer.mjs'
import { showActionStatus, type HostedLobby } from './hosted-lobby.mjs'
import { requestHostedMatch } from './hosted-match-request.mjs'
import { isMatchId, normalizeSeatCode } from './hosted-seats.mjs'
import { required } from './required-value.mjs'

interface SeatClaim extends MatchAnswer {
  readonly token?: string
  readonly name?: string
  readonly players?: number
}

const isClaim = (value: unknown): value is SeatClaim =>
  value !== null && value !== undefined

function claimIdentifier(claims: Map<string, string>, invitation: string) {
  const known = claims.get(invitation)
  if (known) return known

  const key = `heroes-goonk.invite.${invitation}`
  let claimId: string = crypto.randomUUID()
  try {
    claimId =
      localStorage.getItem(key) || sessionStorage.getItem(key) || claimId
    localStorage.setItem(key, claimId)
    sessionStorage.removeItem(key)
  } catch {}

  claims.set(invitation, claimId)

  return claimId
}

function refusal(
  error: string | undefined,
  status: number,
  translate: HostTranslate,
) {
  if (error === 'host-offline')
    return translate(
      'Ask the host to launch the game before joining.',
      'Demande à l’hôte de lancer la partie avant de rejoindre.',
    )

  if (error === 'no-seats')
    return translate(
      'All seats are taken. Use Resume match if you already joined.',
      'Toutes les places ont été attribuées. Utilise Reprendre la partie si tu as déjà joué.',
    )

  return status === 401
    ? translate(
        'Unknown game code or already used invitation.',
        'Code inconnu ou invitation déjà utilisée.',
      )
    : translate(
        'Could not verify the code right now. Try again later.',
        'Impossible de vérifier le code pour le moment. Réessaie plus tard.',
      )
}

export async function claimInvitation(
  lobby: HostedLobby,
  invitation: string,
  attempt: string,
  onWait: () => void,
) {
  const { session, seats, claims, translate } = lobby
  const endpoint = required(lobby.endpoints.poolEndpoint, 'pool endpoint')
  const claimId = claimIdentifier(claims, invitation)
  const url = new URL('/hosted/matches/claim', endpoint)
  url.searchParams.set('attempt', attempt)
  const response = await requestHostedMatch(
    url,
    {
      method: 'POST',
      credentials: 'omit',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: invitation, claimId }),
    },
    onWait,
  )
  const claim: unknown = await response.json().catch(() => ({}))
  if (!isClaim(claim)) throw new TypeError('Missing invitation response')

  if (!response.ok) {
    showActionStatus(lobby, refusal(claim.error, response.status, translate))

    return false
  }

  const { matchId, token = '', name, players } = claim
  if (!isMatchId(matchId) || !normalizeSeatCode(token))
    throw new Error('Invalid invitation response.')

  session.saved = seats.remember({ endpoint, matchId, token, name, players })
  lobby.join.input.value = ''

  return true
}
