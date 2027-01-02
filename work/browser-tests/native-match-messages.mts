import type {
  Packet,
  MatchRequests,
  MessageHeader,
  MatchAnswer,
} from './native-match-messages.types.mts'

const headerLength = 4
const encoded = { group: 7, part: 0x7f, more: 0x80, last: 0x3f, minus: 0x40 }
const messageTypes = {
  applied: 84,
  notice: 85,
  arrangeStacks: 183,
  endTurn: 180,
  visitBuilding: 186,
  moveArtifact: 190,
  trade: 193,
  formation: 194,
  save: 202,
  chat: 203,
  splitStack: 204,
  exchangeArtifacts: 208,
  sortBackpack: 209,
  costume: 210,
  pause: 212,
  greeting: 216,
  restart: 222,
  prepare: 223,
  localState: 243,
  received: 251,
  townName: 253,
  statistics: 256,
}
const resourceTrade = 0
const creatureSale = 2
const resourceAlternative = 0
const slotAlternative = 1
const listAlternative = 4
const loadGame = 1

export const flag: (value: boolean) => Buffer = (value) =>
  Buffer.from([value ? 1 : 0])

export function integer(value: number): Buffer {
  const bytes = []
  let rest = Math.abs(value)
  while (rest > encoded.last) {
    bytes.push((rest & encoded.part) | encoded.more)
    rest = Math.floor(rest / (encoded.part + 1))
  }

  bytes.push(rest | (value < 0 ? encoded.minus : 0))

  return Buffer.from(bytes)
}

export const text: (value: string) => Buffer = (value) =>
  Buffer.concat([integer(Buffer.byteLength(value)), Buffer.from(value)])

const message = (type: number, ...fields: Buffer[]): Buffer =>
  Buffer.concat([flag(false), integer(0), integer(type), ...fields])

export const request =
  (type: number, ...fields: Buffer[]): Packet =>
  ({ player, number }) =>
    message(type, integer(player), integer(number), ...fields)

export function greeting(version: number): Buffer {
  const release = Buffer.alloc(headerLength)
  release.writeInt32LE(version)

  return message(
    messageTypes.greeting,
    text('seat'),
    integer(1),
    text('Seat'),
    integer(loadGame),
    integer(-1),
    integer(-1),
    release,
  )
}

export const changeTypes = {
  resources: 91,
  artifacts: 173,
}

export const requests: MatchRequests = {
  chat: (words) => request(messageTypes.chat, text(words), integer(0)),
  endTurn: () => request(messageTypes.endTurn),
  visitBuilding: (town, building) =>
    request(messageTypes.visitBuilding, integer(town), integer(building)),
  swapStacks: (army, other = army) =>
    request(
      messageTypes.arrangeStacks,
      ...[1, 0, 1, army, other, 0].map(integer),
    ),
  looseFormation: (hero) =>
    request(messageTypes.formation, integer(hero), integer(0)),
  townName: (town, name) =>
    request(messageTypes.townName, integer(town), text(name)),
  wearCostume: (hero, costume) =>
    request(messageTypes.costume, integer(hero), integer(costume), flag(false)),
  saveCostume: (hero, costume) =>
    request(messageTypes.costume, integer(hero), integer(costume), flag(true)),
  moveArtifact: (hero, source, target) =>
    request(
      messageTypes.moveArtifact,
      ...[source, target].flatMap((slot) => [
        integer(hero),
        integer(slot),
        flag(false),
      ]),
    ),
  giveBackpack: (hero, holder) =>
    request(
      messageTypes.exchangeArtifacts,
      integer(hero),
      integer(holder),
      flag(false),
      flag(false),
      flag(true),
    ),
  tradeResource: (market, hero, [sold, bought], amount) =>
    request(
      messageTypes.trade,
      integer(market),
      integer(hero),
      integer(resourceTrade),
      ...[sold, bought].flatMap((resource) => [
        integer(1),
        integer(resourceAlternative),
        integer(resource),
      ]),
      integer(1),
      integer(amount),
    ),
  save: (name) => request(messageTypes.save, flag(true), text(name)),
  pause: () => request(messageTypes.pause),
  statistics: () => request(messageTypes.statistics),
  sortBackpack: (hero) =>
    request(messageTypes.sortBackpack, integer(hero), integer(0)),
  splitStack: (army) =>
    request(messageTypes.splitStack, integer(0), integer(army), integer(1)),
  incompleteTrade: () =>
    request(
      messageTypes.trade,
      integer(0),
      integer(0),
      integer(creatureSale),
      integer(1),
      integer(slotAlternative),
      integer(0),
      integer(0),
      integer(0),
    ),
  nestedState(levels) {
    const level = [integer(0), flag(false)]
    const opening = Buffer.concat([
      ...level,
      integer(listAlternative),
      integer(1),
    ])

    return request(
      messageTypes.localState,
      ...Array.from({ length: levels }, () => opening),
      ...level,
      integer(0),
    )
  },
}

export const restartMatch = () => message(messageTypes.restart)

export const prepareMatch = () => message(messageTypes.prepare)

export function frame(content: Buffer): Buffer {
  const header = Buffer.alloc(headerLength)
  header.writeUInt32LE(content.length)

  return Buffer.concat([header, content])
}

function reader(content: Buffer): () => number {
  let position = 0

  return () => {
    let value = 0
    let scale = 1
    let byte = content[position++]
    if (byte === undefined) {
      throw new Error('Missing message byte')
    }

    while (byte & encoded.more) {
      value += (byte & encoded.part) * scale
      scale *= encoded.part + 1
      byte = content[position++]
      if (byte === undefined) {
        throw new Error('Missing message byte')
      }
    }

    value += (byte & encoded.last) * scale

    return byte & encoded.minus ? -value : value
  }
}

function readHeader(content: Buffer): MessageHeader {
  const next = reader(content)
  const [missing, , type] = [next(), next(), next()]
  if (missing) return {}

  const [, number] = type === messageTypes.applied ? [next(), next()] : []

  return { type, number }
}

function answerCollector(): (content: Buffer) => MatchAnswer | undefined {
  let accepted = true
  let changes: (number | undefined)[] = []

  return (content) => {
    const { type, number } = readHeader(content)
    if (type === messageTypes.received) {
      accepted = true
      changes = []
    }

    changes.push(type)
    if (type === messageTypes.notice) accepted = false

    return type === messageTypes.applied
      ? { number, accepted, changes }
      : undefined
  }
}

export async function* readAnswers(
  stream: AsyncIterable<Uint8Array>,
): AsyncGenerator<MatchAnswer, void, unknown> {
  const readAnswer = answerCollector()
  let received = Buffer.alloc(0)
  for await (const chunk of stream) {
    received = Buffer.concat([received, chunk])
    while (received.length >= headerLength) {
      const end = headerLength + received.readUInt32LE()
      if (received.length < end) break

      const content = received.subarray(headerLength, end)
      received = received.subarray(end)
      const answer = content.length > 0 && readAnswer(content)
      if (answer) yield answer
    }
  }
}
