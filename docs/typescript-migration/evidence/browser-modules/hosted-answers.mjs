export const matches = ['1', '2', '3'].map(
  (digit) => `${digit.repeat(8)}-2222-3333-4444-555555555555`,
)
export const shortCodes = ['SEAT00000001', 'SEAT00000002', 'HGAT00000003']

const previewAnswer = ({ pick }) =>
  pick([
    null,
    { matchId: matches[0], players: 4 },
    ...matches.map((matchId) => ({
      matchId,
      players: pick([2, 4]),
      connectedPlayers: pick([0, 0, 1]),
      computerPlayers: pick([undefined, 0, 1, 2]),
      canDelete: pick([true, true, false]),
      isHost: pick([undefined, true, false]),
    })),
  ])

const claimAnswer = ({ pick }) =>
  pick([
    null,
    { error: 'host-offline' },
    { error: 'no-seats' },
    { matchId: matches[1] },
    { matchId: 'broken', token: shortCodes[1] },
    ...matches.map((matchId) => ({
      matchId,
      token: pick(shortCodes),
      name: pick([undefined, 'Gamma']),
      players: pick([undefined, 3]),
    })),
  ])

const accessAnswer = ({ pick }) =>
  pick([
    null,
    'text',
    { matchId: 'broken' },
    { poolStatus: 'starting' },
    { poolStatus: 'starting' },
    ...matches.flatMap((matchId) => [
      { matchId, playable: true, name: pick([undefined, 'Delta']), players: 2 },
      { matchId, playable: true },
      { matchId, playable: true, poolStatus: 'busy' },
      { matchId, playable: pick([undefined, false]) },
      { matchId, scenarioStatus: pick(['choose', 'loading']) },
      {
        matchId,
        scenarioStatus: 'choose',
        scenarios: [{ id: 'one', name: 'One' }, { id: 'two' }],
      },
    ]),
  ])

export function chooseAnswer(random, { method, address, body }) {
  const { pick } = random
  const { searchParams: query, pathname } = address
  if (query.has('preview')) return previewAnswer(random)
  if (query.has('alerts'))
    return pick([
      null,
      {},
      ...matches.map((matchId) => ({
        matchId,
        alertsEnabled: pick([true, false, undefined]),
      })),
    ])
  if (pathname.endsWith('/claim')) return claimAnswer(random)
  if (query.has('players'))
    return { scenarios: [{ id: 'map', name: 'Map', width: 36, height: 36 }] }
  if (method === 'DELETE')
    return pick([
      null,
      {},
      { error: 'match-not-found' },
      { error: 'players-connected' },
    ])
  if (pathname === '/hosted/matches' && body)
    return pick([
      { matchId: matches[2], hostToken: shortCodes[2], roomCode: 'ROOM' },
      { hostToken: shortCodes[2], roomCode: 'ROOM' },
      { error: 'full' },
    ])
  return accessAnswer(random)
}

export function createServiceWorker({ next, pick }, journal) {
  const subscribe = async ({ userVisibleOnly, applicationServerKey }) => {
    journal.push(['subscribe', userVisibleOnly, [...applicationServerKey]])
    if (!next(5)) throw new Error('refused')
    return { toJSON: () => ({ endpoint: 'push' }) }
  }
  const registration = {
    active: next(4) > 0,
    pushManager: pick([{ subscribe }, { subscribe }, { subscribe }, {}]),
  }
  const found = pick([registration, registration, undefined])
  return {
    getRegistration: async () => {
      if (!next(6)) throw new Error('registration')
      return found
    },
    ready: next(3) ? Promise.resolve(registration) : new Promise(() => {}),
  }
}

export function stubPrototypes(journal) {
  const { prototype } = HTMLDialogElement
  prototype.showModal = function showModal() {
    this.open = true
  }
  prototype.close = function close() {
    if (!this.open) return
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
  Element.prototype.scrollIntoView = function scrollIntoView(options) {
    journal.push(['scroll', this.textContent, options])
  }
  return () => {
    delete prototype.showModal
    delete prototype.close
    delete Element.prototype.scrollIntoView
  }
}
