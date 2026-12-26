import {
  describe,
  onStage,
  releaseScreen,
  send,
  series,
  speak,
} from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import { settle, stubGlobals } from '../virtual-clock.mjs'

const people = ['Ada', 'Élie', '<Bo>', undefined]
const stagePage =
  '<nav class="mobile-top"></nav><div class="mobile-play"></div>'

function createRooms({ next, pick }) {
  const room = (index) => ({
    id: `room-${index}`,
    host: pick(['Ada', '<Bo>']),
    name: pick([undefined, 'Friends & co']),
    size: 1 + next(3),
    limit: 2 + next(6),
  })
  return next(4) ? [0, 1].slice(next(3)).map(room) : undefined
}

function createScenarios({ next, pick }) {
  const scenario = (index) => ({
    index,
    name: pick(['Alpha', 'Çédille', 'Goonks', '000 - Château Goonk']),
    path: `Maps/${index}`,
    width: pick([36, 72]),
    height: 72,
    players: pick([2, 4, 8]),
    humanSeats: pick([undefined, 2, 4]),
    castleChoice: pick([true, false]),
    humanCastleChoices: pick([undefined, 0, 2]),
  })
  return next(6) ? [0, 1, 2, 3].slice(next(5)).map(scenario) : undefined
}

function createState(random) {
  const { next, pick } = random
  return {
    mode: next(12) ? 'online-lobby' : 'menu',
    onlinePage: pick([
      undefined,
      'browser',
      'create',
      'preview',
      ...Array(6).fill('match'),
    ]),
    onlineAccount: pick([undefined, 'Ada']),
    onlineHost: next(4) > 0,
    onlineLoading: !next(4),
    onlineSaveAvailable: pick([true, false]),
    onlineCanResume: pick([true, false]),
    onlineCreating: !next(6),
    onlinePlayerCount: next(4),
    onlineRoomLimit: next(7),
    onlineTurnMinutes: pick([undefined, 0, 1, 3, 5, 10, 7]),
    onlinePlayers: pick([undefined, null, [], ['Ada', '<Bo>']]),
    onlineInvites: createRooms(random),
    onlineRooms: createRooms(random),
    onlineInviteCandidates: next(6)
      ? people.slice(next(4)).map((name, index) => ({
          id: `player-${index}`,
          name,
          invited: !next(4),
        }))
      : undefined,
    onlineFactions: pick([
      undefined,
      null,
      [{ id: 0, name: 'Castle' }],
      [
        { id: 0, name: 'Castle' },
        { id: 1, name: '<Tower>' },
      ],
    ]),
    onlineFaction: pick([undefined, -1, 1]),
    onlineRandomFaction: pick([true, false]),
    onlineCheatsAllowed: pick([true, false]),
    onlineScenarios: createScenarios(random),
    onlineScenarioIndex: pick([undefined, 0, 1, 2]),
    onlineScenarioFits: pick([undefined, true, false]),
    mapsLoading: !next(3),
    selectedMap: pick([undefined, 'Alpha', 'Goonks']),
  }
}

const createModule = (journal) => ({
  HEAPU8: new Uint8Array(64),
  _malloc: () => 8,
  _free: (pointer) => journal.push(['free', pointer]),
  _vcmiOnlineRoomAction(action, pointer, length) {
    const bytes = this.HEAPU8.slice(pointer, pointer + length)
    journal.push(['room', action, new TextDecoder().decode(bytes)])
  },
})

function playerSteps({ pick }, stage) {
  const press = (selector) => () => {
    const buttons = [...stage.querySelectorAll(selector)]
    if (buttons.length) pick(buttons).click()
  }
  const change =
    (selector, action, name = 'change') =>
    () => {
      const field = stage.querySelector(selector)
      if (!field) return
      action(field)
      send(field, name)
    }
  const search = (field) => {
    field.value = pick(['', 'a', 'é', 'absent'])
  }
  return [
    press('[data-room-action]'),
    press('[data-room-action]'),
    press('[data-room-action]:not([data-room-action=classic])'),
    press('[data-room-action=scenario]'),
    press('[data-room-action=choose-scenario]'),
    press('[data-room-action=invite],[data-room-action=send-invite]'),
    press('[data-room-action=start],[data-room-action=join]'),
    change('[data-online-faction]', (field) => {
      field.value = pick(['-1', '0', '1'])
    }),
    change('[data-online-cheats]', (field) => {
      field.checked = !field.checked
    }),
    change('[data-online-player-search]', search, 'input'),
    change('[data-online-scenario-search]', search, 'input'),
    change('.online-lobby-body', (body) => {
      body.scrollTop = pick([0, 40])
    }),
  ]
}

function createActions(random, context) {
  const { next, pick } = random
  const { stage, lobby, journal, page } = context
  const update = (changes) => {
    context.state = { ...context.state, ...changes }
    lobby.update(context.state)
  }
  return [
    () => update(createState(random)),
    () =>
      update({
        ...createState(random),
        mode: 'online-lobby',
        onlinePage: 'match',
      }),
    () => update({}),
    () => update({ onlineScenarioIndex: next(4) }),
    () => update({ onlineScenarios: createScenarios(random) }),
    () => {
      page.time += pick([500, 5999, 6000, 6001])
      update({})
    },
    () => lobby.show(),
    () => lobby.openScenarios(),
    () => speak(random),
    () => {
      globalThis.Module = next(4) ? createModule(journal) : undefined
    },
    ...playerSteps(random, stage),
    ...playerSteps(random, stage),
  ]
}

async function play(module, seed, address) {
  const random = createRandom(seed)
  const journal = []
  const page = { time: 1000 }
  const nativeNow = Date.now
  speak(random)
  const restore = stubGlobals({
    Module: createModule(journal),
    fetch: async () => ({ ok: true, json: async () => ({ previews: {} }) }),
  })
  Date.now = () => page.time
  try {
    const previews = new URL('./scenario-preview.mjs', address)
    await (await import(previews)).warmScenarioPreviews()
    return await onStage(stagePage, async (stage) => {
      const record =
        (name) =>
        (...values) =>
          journal.push([name, ...values])
      const lobby = module.createOnlineLobby(
        stage,
        record('command'),
        record('refresh'),
        record('notify'),
      )
      const context = { stage, lobby, journal, page, state: {} }
      const actions = createActions(random, context)
      actions[1]()
      for (let step = 0; step < 24; step++) {
        random.pick(actions)()
        if (random.next(3)) await settle()
        journal.push(describe(stage), lobby.active, lobby.classic)
      }
      return journal
    })
  } finally {
    Date.now = nativeNow
    restore()
    await releaseScreen(address)
  }
}

export default () => series(150, play)
