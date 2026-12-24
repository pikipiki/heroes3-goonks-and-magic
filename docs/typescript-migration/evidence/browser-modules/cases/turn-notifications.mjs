import { createRandom, oddValues } from '../inputs.mjs'

const permissions = ['granted', 'granted', 'denied', 'default']

function createWorld(random, log) {
  const world = { hidden: true, language: 'en', permission: 'granted' }
  const failure = random.pick(['', '', '', 'read', 'write', 'ask', 'show'])
  const act = (name, result) => {
    if (failure === name) throw new Error(name)
    return result
  }
  const saved = random.pick(['true', 'true', 'false', null])
  const registration = {
    active: random.pick([true, true, null]),
    showNotification: async (...content) => {
      log.push(['show', ...content])
      return act('show')
    },
  }
  const found = random.pick([registration, registration, registration, null])
  world.options = {
    storage: {
      getItem: (key) => (log.push(['read', key]), act('read', saved)),
      setItem: (key, text) => (log.push(['write', key, text]), act('write')),
    },
    notification: random.pick([undefined, {}, null, 1, 2, 3, 4, 5, 6]),
    serviceWorker: random.next(9)
      ? { getRegistration: async () => (world.onLookup?.(), found) }
      : null,
    hidden: () => world.hidden,
    language: random.next(6) ? () => world.language : undefined,
  }
  if (typeof world.options.notification === 'number')
    world.options.notification = {
      get permission() {
        return world.permission
      },
      requestPermission: async () => (
        log.push('ask'),
        act('ask', world.answer)
      ),
    }
  return world
}

async function playSequence(module, seed) {
  const random = createRandom(seed)
  const log = []
  const world = createWorld(random, log)
  globalThis.Notification = undefined
  const turns = module.createTurnNotifications(world.options)
  const states = () => ({
    onlineGame: random.pick([true, true, true, false]),
    turn: random.pick([true, true, false, undefined]),
    day: random.pick([1, 7, 7, 0]),
  })
  for (let index = 0; index < 12; index++) {
    world.hidden = random.next(4) > 0
    world.language = random.pick(['en', 'fr', undefined])
    world.permission = random.pick(permissions)
    world.answer = random.pick(permissions)
    world.onLookup = random.next(3)
      ? undefined
      : () => {
          world.hidden = false
        }
    if (random.next(3)) log.push(['update', await turns.update(states())])
    else {
      const asked = [turns.toggle(), turns.toggle()]
      log.push(['toggle', turns.pending, await Promise.all(asked)])
    }
    log.push([turns.supported, turns.enabled, turns.pending])
  }
  return [log.map(withoutPlace), Object.keys(turns)]
}

const withoutPlace = (entry) =>
  entry[0] === 'show'
    ? [
        ...entry.slice(0, 2),
        {
          ...entry[2],
          icon: entry[2].icon.replace(/^.*\/(before|after)\//, ''),
        },
      ]
    : entry

export default function* turnNotificationCases() {
  for (let seed = 1; seed <= 4000; seed++)
    yield [`sequence ${seed}`, (module) => playSequence(module, seed)]
  for (const value of oddValues)
    yield [
      `odd state ${String(value)}`,
      (module) =>
        module
          .createTurnNotifications({
            storage: { getItem: () => 'true' },
            notification: { permission: 'granted', requestPermission() {} },
            serviceWorker: {},
            hidden: () => true,
          })
          .update({ onlineGame: value, turn: value, day: value }),
    ]
}
