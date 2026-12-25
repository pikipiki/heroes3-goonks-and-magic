const legacySeatCodePattern = /^[A-Za-z0-9_-]{43}$/
const shortSeatCodePattern = /^[0-9A-HJKMNP-TV-Z]{12}$/
const matchPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/
const rememberedSeatKey = 'heroes-goonk.hosted-seat'
const rememberedLimit = 101
export const isMatchId = (value) =>
  typeof value === 'string' && matchPattern.test(value)
export function normalizeSeatCode(value) {
  const compact = value.replace(/\s/g, '')
  if (legacySeatCodePattern.test(compact)) return compact
  const short = compact
    .replace(/-/g, '')
    .toUpperCase()
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
  return shortSeatCodePattern.test(short) ? short : ''
}
export const isPoolToken = (token) =>
  shortSeatCodePattern.test(token) || token.startsWith('HG')
export function requestedHostedMatch(search = location.search) {
  const match = new URLSearchParams(search).get('match')
  return isMatchId(match) ? match : null
}
export const sameMatch = (left, right) =>
  left?.matchId === right?.matchId && left?.endpoint === right?.endpoint
const isSeat = (value) =>
  typeof value === 'object' &&
  value !== null &&
  'endpoint' in value &&
  'matchId' in value &&
  isMatchId(value.matchId) &&
  'token' in value &&
  typeof value.token === 'string' &&
  normalizeSeatCode(value.token) !== ''
export function createSeatStore({ endpoint, poolEndpoint }) {
  const isKnown = (seat) =>
    seat.endpoint === endpoint ||
    (Boolean(poolEndpoint) && seat.endpoint === poolEndpoint)
  function list() {
    try {
      const value = JSON.parse(
        localStorage.getItem(rememberedSeatKey) ?? 'null',
      )
      const seats = Array.isArray(value) ? value : [value]
      return seats.filter(isSeat).filter(isKnown)
    } catch {
      return []
    }
  }
  function write(seats) {
    try {
      localStorage.setItem(rememberedSeatKey, JSON.stringify(seats))
    } catch {}
  }
  return {
    list,
    forget(seat) {
      write(
        list().filter(
          (item) => !sameMatch(item, seat) || item.token !== seat?.token,
        ),
      )
    },
    remember({ endpoint: target, matchId, token, name, players }) {
      const seats = list()
      const identity = { matchId, endpoint: target }
      const previous = seats.find((item) => sameMatch(item, identity))
      const seat = {
        endpoint: target,
        matchId,
        token: normalizeSeatCode(token),
        name: name || previous?.name,
        players: players || previous?.players,
      }
      const others = seats.filter((item) => !sameMatch(item, seat))
      write([seat, ...others].slice(0, rememberedLimit))
      return seat
    },
  }
}
