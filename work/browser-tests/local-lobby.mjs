import { randomUUID } from 'node:crypto'
import { EventEmitter, once } from 'node:events'

const headerSize = 4
const openStatuses = ['public', 'private', 'busy']
const longestWait = 120_000

function pack(bytes) {
  const header = Buffer.alloc(headerSize)
  header.writeUInt32LE(bytes.length)
  return Buffer.concat([header, bytes])
}

function packetReader(receive) {
  let pending = Buffer.alloc(0)
  return (data) => {
    pending = Buffer.concat([pending, Buffer.from(data)])
    while (pending.length >= headerSize) {
      const end = headerSize + pending.readUInt32LE()
      if (pending.length < end) return
      const packet = pending.subarray(headerSize, end)
      pending = pending.subarray(end)
      if (packet.length > 0) receive(packet)
    }
  }
}

const person = ({ accountID, displayName }) => ({ accountID, displayName })

const describeRoom = (room) => ({
  gameRoomID: room.gameRoomID,
  hostAccountID: room.host.accountID,
  hostAccountDisplayName: room.host.displayName,
  description: room.description,
  version: room.version,
  mods: room.mods,
  status: room.status,
  playerLimit: room.playerLimit,
  ageSeconds: 0,
  participants: room.participants.map(person),
  invited: [],
})

function createDirectory() {
  const accounts = new Map()
  const rooms = new Map()
  const online = () => [...accounts.values()].filter(({ link }) => link)
  const send = (link, message) =>
    link.send(pack(Buffer.from(JSON.stringify(message))))
  const announce = (message) => {
    for (const { link } of online()) send(link, message)
  }
  const roomList = () => ({
    type: 'activeGameRooms',
    gameRooms: [...rooms.values()]
      .filter(({ status }) => openStatuses.includes(status))
      .map(describeRoom),
  })
  return {
    accounts,
    rooms,
    send,
    roomList,
    refuse: (link, reason) => send(link, { type: 'operationFailed', reason }),
    announceRooms: () => announce(roomList()),
    announceAccounts: () =>
      announce({
        type: 'activeAccounts',
        accounts: online().map((account) => ({
          ...person(account),
          status: 'In Lobby',
        })),
      }),
    owner: ({ accountID, accountCookie }) => {
      const account = accounts.get(accountID)
      return account?.accountCookie === accountCookie ? account : undefined
    },
  }
}

function accountMessages(directory) {
  const { accounts, send, refuse } = directory
  return {
    clientRegister(link, { displayName }) {
      const taken = [...accounts.values()].some(
        (account) => account.displayName === displayName,
      )
      if (taken) return refuse(link, 'Account name already in use')
      const account = {
        accountID: randomUUID(),
        accountCookie: randomUUID(),
        displayName,
      }
      accounts.set(account.accountID, account)
      const { accountID, accountCookie } = account
      return send(link, { type: 'accountCreated', accountID, accountCookie })
    },
    clientLogin(link, message) {
      const account = directory.owner(message)
      if (!account) return refuse(link, 'Authentication failure')
      account.link = link
      link.account = account
      const { accountCookie, displayName } = account
      send(link, { type: 'clientLoginSuccess', accountCookie, displayName })
      for (const channelName of message.languageRooms ?? ['english'])
        send(link, {
          type: 'chatHistory',
          channelType: 'global',
          channelName,
          messages: [],
        })
      directory.announceAccounts()
      send(link, directory.roomList())
      return send(link, { type: 'matchesHistory', matchesHistory: [] })
    },
  }
}

function roomMessages(directory) {
  const { rooms, send, refuse } = directory
  return {
    activateGameRoom(link, { roomType, playerLimit }) {
      const room = [...rooms.values()].find(
        ({ host, status }) => host === link.account && status === 'idle',
      )
      if (!room) return refuse(link, 'Failed to find idle server to join!')
      Object.assign(room, { status: roomType, playerLimit })
      room.participants.push(link.account)
      directory.announceRooms()
      const { gameRoomID } = room
      return send(link, {
        type: 'joinRoomSuccess',
        gameRoomID,
        proxyMode: false,
      })
    },
    joinGameRoom(link, { gameRoomID }) {
      const room = rooms.get(gameRoomID)
      if (room?.status !== 'public')
        return refuse(link, 'Room does not accepts new players!')
      if (room.participants.length >= room.playerLimit)
        return refuse(link, 'Room is already full!')
      room.participants.push(link.account)
      const { accountID } = link.account
      send(room.link, { type: 'accountJoinsRoom', accountID })
      return directory.announceRooms()
    },
    changeRoomDescription(link, { description }) {
      link.room.description = description
      directory.announceRooms()
    },
    gameStarted(link) {
      link.room.status = 'busy'
      directory.announceRooms()
    },
    leaveGameRoom(link, { accountID }) {
      link.room.participants = link.room.participants.filter(
        (account) => account.accountID !== accountID,
      )
      directory.announceRooms()
    },
  }
}

function serverMessages(directory) {
  const { accounts, rooms, send, refuse } = directory
  const waiting = []
  return {
    serverLogin(link, message) {
      const host = directory.owner(message)
      const { gameRoomID, version, mods = [], accountCookie } = message
      if (!host || rooms.has(gameRoomID))
        return refuse(link, 'Invalid credentials')
      link.room = {
        gameRoomID,
        version,
        mods,
        host,
        link,
        status: 'idle',
        description: '',
        playerLimit: 1,
        participants: [],
      }
      rooms.set(gameRoomID, link.room)
      return send(link, { type: 'serverLoginSuccess', accountCookie })
    },
    serverProxyLogin(link, { gameRoomID, guestAccountID, accountCookie }) {
      const guest = accounts.get(guestAccountID)
      const { host } = rooms.get(gameRoomID)
      if (!guest?.link || host.accountCookie !== accountCookie)
        return refuse(link, 'Invalid credentials')
      waiting.push({ gameRoomID, guest, link })
      return send(guest.link, {
        type: 'joinRoomSuccess',
        gameRoomID,
        proxyMode: true,
      })
    },
    clientProxyLogin(link, message) {
      const guest = directory.owner(message)
      const seat = waiting.findIndex(
        (entry) =>
          entry.guest === guest && entry.gameRoomID === message.gameRoomID,
      )
      if (seat < 0) return refuse(link, 'Invalid credentials')
      const [{ link: game }] = waiting.splice(seat, 1)
      link.peer = game
      game.peer = link
      return undefined
    },
  }
}

export function createLocalLobby() {
  const directory = createDirectory()
  const answers = {
    ...accountMessages(directory),
    ...roomMessages(directory),
    ...serverMessages(directory),
  }
  const received = []
  const unknown = []
  const arrivals = new EventEmitter()
  let relayed = 0
  const accept = (socket) => {
    const link = { send: (data) => socket.send(data) }
    const receive = packetReader((packet) => {
      if (link.peer) {
        relayed += 1
        link.peer.send(pack(packet))
        return
      }
      const message = JSON.parse(packet.toString())
      const answer = answers[message.type]
      received.push(message.type)
      if (answer) answer(link, message)
      else unknown.push(message.type)
      arrivals.emit('message')
    })
    socket.onMessage(receive)
    socket.onClose(() => {
      if (link.account) link.account.link = undefined
      if (link.room) link.room.status = 'closed'
    })
  }
  return {
    accept,
    unknown,
    relayedPackets: () => relayed,
    async heard(type) {
      const signal = AbortSignal.timeout(longestWait)
      while (!received.includes(type))
        await once(arrivals, 'message', { signal }).catch(() => {
          throw new Error(`The lobby never received ${type}: ${received}`)
        })
    },
  }
}
