import { combinations, createRandom } from '../inputs.mjs'
import { stubGlobals } from '../virtual-clock.mjs'

const translations = {
  en: (english) => english,
  fr: (_english, french) => french,
}
const views = ['browser', 'create', 'preview', 'match', 'invite', 'scenario']
const names = ['Orrin & <b>', 'Kyrre', '', undefined]

const createRoom = ({ next, pick }) => ({
  id: pick(['room-1', 'room "2"']),
  host: pick(['Host & <b>', 'Gem']),
  name: pick(names),
  size: next(4),
  limit: 4,
})

function createEntry(random) {
  const { next, pick } = random
  const rooms = () =>
    pick([undefined, [], [createRoom(random), createRoom(random)]])
  return {
    state: {
      onlineInvites: rooms(),
      onlineRooms: rooms(),
      onlineCreating: pick([undefined, true, false]),
      onlinePreview: pick([undefined, null, createRoom(random)]),
      onlineJoinError: pick([undefined, '', 'Full & <b>']),
    },
    translate: translations[pick(['en', 'fr'])],
    sending: pick([undefined, null, 0, 1, 'room-1']),
    limit: next(9),
    privateRoom: pick([true, false]),
    loadGame: pick([true, false]),
  }
}

function invite(module, seed) {
  const { next, pick } = createRandom(seed)
  const nativeNow = Date.now
  Date.now = () => 5000
  try {
    return module.onlineInviteMarkup(
      {
        onlineInviteCandidates: pick([
          undefined,
          names.map((name, id) => ({
            id: `player ${id}`,
            name,
            invited: next(4) === 0,
          })),
        ]),
        onlinePlayers: pick([undefined, [], ['Kyrre']]),
      },
      pick(['', ' ', 'O', ' kyr ', 'zzz']),
      new Map([
        ['player 0', pick([4999, 5000, 5001])],
        ['player 1', pick([4999, 5000, 5001])],
      ]),
      translations[pick(['en', 'fr'])],
    )
  } finally {
    Date.now = nativeNow
  }
}

function send(module, { pointer, failing, tools }, target) {
  const journal = []
  const memory = new Uint8Array(64)
  const engine = {
    HEAPU8: memory,
    _malloc: (size) => {
      journal.push(['reserve', size])
      return pointer
    },
    _free: (address) => journal.push(['release', address]),
    _vcmiOnlineRoomAction: (...order) => {
      journal.push(order)
      if (failing) throw new RangeError('engine')
    },
  }
  const restore = stubGlobals({
    window: { Module: { engine, none: undefined, bare: {} }[tools] },
  })
  try {
    module.sendOnlineRoomAction(7, target)
  } catch (error) {
    journal.push(error.name)
  } finally {
    restore()
  }
  return [journal, [...memory]]
}

export default function* roomCases() {
  for (const language of ['en', 'fr'])
    for (const view of [...views, 'unknown'])
      yield [
        `title ${language} ${view}`,
        (module) => [
          module.onlineRoomTitle(view, translations[language]),
          module.onlineUnconfirmedMessage(
            view === 'scenario',
            translations[language],
          ),
        ],
      ]
  for (const options of [
    undefined,
    ...combinations({
      primary: [undefined, true],
      disabled: [undefined, true],
      pressed: [undefined, true, false],
      id: [undefined, 'room "1"'],
      details: [undefined, 'More & <b>'],
    }),
  ])
    yield [
      `button ${JSON.stringify(options)}`,
      (module) => module.onlineRoomButton('Label & <b>', 'join', options),
    ]
  for (const transport of combinations({
    pointer: [0, 8],
    failing: [true, false],
    tools: ['engine', 'none', 'bare'],
  }))
    for (const target of ['room-1', 'é', '', undefined])
      yield [
        `send ${JSON.stringify(transport)} ${target}`,
        (module) => send(module, transport, target),
      ]
  for (let seed = 1; seed <= 400; seed++) {
    yield [`invite ${seed}`, (module) => invite(module, seed)]
    for (const view of ['browser', 'create', 'preview', 'other'])
      yield [
        `entry ${view} ${seed}`,
        (module) =>
          module.onlineRoomEntryMarkup(view, createEntry(createRandom(seed))),
      ]
  }
}
