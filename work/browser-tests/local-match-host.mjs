import { randomBytes, randomUUID } from 'node:crypto'
import { EventEmitter, once } from 'node:events'
import { json } from 'node:stream/consumers'

const alertsPath = '/hosted/turn-notifications'
const roomCode = 'GANT'
const longestWait = 120_000
const seatReplacedCode = 4001
const brokenLink = 1011
const newToken = () => randomBytes(6).toString('hex').toUpperCase()

function createMatch({ scenario, humanSeats, factions }, name) {
  return {
    matchId: randomUUID(),
    name,
    scenario,
    factions,
    seats: humanSeats,
    owners: new Map(),
    connected: new Map(),
  }
}

function claimSeat({ seats, owners }) {
  const taken = [...owners.values()]
  const seat = seats.find((color) => !taken.includes(color))
  if (seat === undefined) return undefined
  const token = newToken()
  owners.set(token, seat)
  return token
}

function createAnswers(engine, matches, explains) {
  let starting
  const refuse = (status, error) => [status, { error }]
  const summary = (match) => ({
    matchId: match.matchId,
    name: match.name,
    players: match.seats.length,
  })
  const wake = (match) => {
    starting ??= engine
      .start(match)
      .then(() => {
        matches.ready = true
      })
      .catch((error) => matches.failures.push(error))
  }
  return {
    slept: () => {
      starting = undefined
    },
    async catalogue({ searchParams }) {
      return [
        200,
        { scenarios: await engine.scenarios(searchParams.get('players')) },
      ]
    },
    async create(_address, settings) {
      const scenarios = await engine.scenarios(settings.players)
      const { name } = scenarios.find((map) => map.id === settings.scenario)
      matches.current = createMatch(settings, name)
      const hostToken = claimSeat(matches.current)
      return [201, { matchId: matches.current.matchId, hostToken, roomCode }]
    },
    async claim(_address, { code }) {
      const match = matches.current
      if (code !== roomCode || !match) return refuse(401, 'unknown-code')
      if (match.connected.size === 0) return refuse(409, 'host-offline')
      const token = claimSeat(match)
      return token
        ? [200, { ...summary(match), token }]
        : refuse(409, 'no-seats')
    },
    async seat({ searchParams }, _body, { method, token }) {
      const match = matches.current
      if (!match?.owners.has(token)) return refuse(401, 'unknown-seat')
      if (method === 'POST') return [200, {}]
      if (searchParams.has('alerts'))
        return [200, { ...summary(match), alertsEnabled: false }]
      if (searchParams.has('preview'))
        return [
          200,
          {
            ...summary(match),
            connectedPlayers: match.connected.size,
            computerPlayers: 0,
          },
        ]
      wake(match)
      return [
        200,
        matches.ready
          ? {
              ...summary(match),
              playable: true,
              ...(explains ? { replacedCode: seatReplacedCode } : {}),
            }
          : { ...summary(match), poolStatus: 'starting' },
      ]
    },
  }
}

const routes = {
  'GET /hosted/matches': 'catalogue',
  'POST /hosted/matches': 'create',
  'POST /hosted/matches/claim': 'claim',
  [`GET ${alertsPath}`]: 'seat',
  [`POST ${alertsPath}`]: 'seat',
}

const createReply = (answers, matches) => async (request, response) => {
  const address = new URL(request.url, 'http://127.0.0.1')
  const { method, headers } = request
  const route = routes[`${method} ${address.pathname}`]
  const token = headers.authorization?.replace('Bearer ', '')
  const body = headers['content-type'] ? await json(request) : {}
  if (!route) matches.failures.push(new Error(`${method} ${request.url}`))
  const [status, answer] = route
    ? await answers[route](address, body, { method, token })
    : [404, { error: 'unknown-route' }]
  response
    .writeHead(status, { 'Content-Type': 'application/json' })
    .end(JSON.stringify(answer))
}

export function openLocalMatchHost(engine, { explains = true } = {}) {
  const matches = { failures: [], ready: false }
  const changes = new EventEmitter()
  const answers = createAnswers(engine, matches, explains)
  const links = new Map()
  const joins = []
  let available = true
  const accept = (socket) => {
    const { owners, connected } = matches.current
    const token = socket
      .protocols()
      .find((protocol) => protocol.startsWith('goonk.'))
      ?.slice('goonk.'.length)
    const seat = owners.get(token)
    if (seat === undefined || !matches.ready || !available) {
      socket.close()
      return
    }
    const code = explains ? seatReplacedCode : brokenLink
    links.get(seat)?.leave(code)
    const stream = engine.join(seat)
    const link = {
      muted: false,
      leave(reason) {
        stream.removeAllListeners('close')
        stream.destroy()
        connected.delete(seat)
        socket.close({ code: reason })
      },
    }
    links.set(seat, link)
    joins.push(seat)
    connected.set(seat, stream)
    changes.emit('change')
    stream.on('data', (bytes) => {
      if (!link.muted) socket.send(bytes)
    })
    stream.on('error', (error) => matches.failures.push(error))
    stream.on('close', () => {
      if (connected.get(seat) === stream) connected.delete(seat)
      socket.close()
      changes.emit('change')
    })
    socket.onMessage((bytes) => {
      if (!link.muted) stream.write(bytes)
    })
    socket.onClose(() => stream.destroy())
  }
  return {
    accept,
    alertsPath,
    service: {
      owns: (address) => address.startsWith('/hosted/'),
      answer: createReply(answers, matches),
    },
    roomCode,
    failures: matches.failures,
    joins,
    mute: (seat) => (links.get(seat).muted = true),
    cut: (seat) => links.get(seat).leave(brokenLink),
    async refuseFor(duration) {
      available = false
      await once(AbortSignal.timeout(duration), 'abort')
      available = true
    },
    async untilJoins(count, limit = longestWait) {
      const signal = AbortSignal.timeout(limit)
      while (joins.length < count) await once(changes, 'change', { signal })
    },
    async sleep() {
      const signal = AbortSignal.timeout(longestWait)
      while (matches.current.connected.size > 0)
        await once(changes, 'change', { signal })
      matches.ready = false
      answers.slept()
      await engine.stop()
    },
    close: () => engine.stop(),
  }
}
