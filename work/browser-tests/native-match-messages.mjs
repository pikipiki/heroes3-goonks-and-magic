const headerLength = 4
const encoded = { group: 7, part: 0x7f, more: 0x80, last: 0x3f, minus: 0x40 }
const messageTypes = {
  applied: 84,
  notice: 85,
  trade: 193,
  save: 202,
  splitStack: 204,
  sortBackpack: 209,
  pause: 212,
  greeting: 216,
  restart: 222,
  prepare: 223,
  localState: 243,
  received: 251,
  statistics: 256,
}
const creatureSale = 2
const slotAlternative = 1
const listAlternative = 4
const loadGame = 1

const flag = (value) => Buffer.from([value ? 1 : 0])

function integer(value) {
  const bytes = []
  let rest = Math.abs(value)
  while (rest > encoded.last) {
    bytes.push((rest & encoded.part) | encoded.more)
    rest = Math.floor(rest / (encoded.part + 1))
  }
  bytes.push(rest | (value < 0 ? encoded.minus : 0))
  return Buffer.from(bytes)
}

const text = (value) =>
  Buffer.concat([integer(Buffer.byteLength(value)), Buffer.from(value)])

const message = (type, ...fields) =>
  Buffer.concat([flag(false), integer(0), integer(type), ...fields])

const request =
  (type, ...fields) =>
  ({ player, number }) =>
    message(type, integer(player), integer(number), ...fields)

export function greeting(version) {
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

export const requests = {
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

export function frame(content) {
  const header = Buffer.alloc(headerLength)
  header.writeUInt32LE(content.length)
  return Buffer.concat([header, content])
}

function reader(content) {
  let position = 0
  return () => {
    let value = 0
    let scale = 1
    let byte = content[position++]
    while (byte & encoded.more) {
      value += (byte & encoded.part) * scale
      scale *= encoded.part + 1
      byte = content[position++]
    }
    value += (byte & encoded.last) * scale
    return byte & encoded.minus ? -value : value
  }
}

function readHeader(content) {
  const next = reader(content)
  const [missing, , type] = [next(), next(), next()]
  if (missing) return {}
  const [, number] = type === messageTypes.applied ? [next(), next()] : []
  return { type, number }
}

function answerCollector() {
  let accepted = true
  return (content) => {
    const { type, number } = readHeader(content)
    if (type === messageTypes.received) accepted = true
    if (type === messageTypes.notice) accepted = false
    return type === messageTypes.applied ? { number, accepted } : undefined
  }
}

export async function* readAnswers(stream) {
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
