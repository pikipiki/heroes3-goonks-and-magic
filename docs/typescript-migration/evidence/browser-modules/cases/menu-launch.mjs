import { createRandom, oddValues } from '../inputs.mjs'

const modes =
  'menu connecting lobby load campaign campaign-scenario campaign-intro campaign-loading map town battle dialog other'.split(
    ' ',
  )
const actions = [20, 23, 47, 20, 23, 47, 99, ...oddValues]

function playSequence(module, seed, useDefaults) {
  const random = createRandom(seed)
  const log = []
  let now = 100
  const launch = module.createMenuLaunch(
    useDefaults
      ? undefined
      : { onChange: (value) => log.push(value), clock: () => now, timeout: 50 },
  )
  const steps = {
    begin: () =>
      launch.begin(random.pick(actions), random.pick(['menu', 'menu', 'town'])),
    observe: () =>
      launch.observe({
        mode: random.pick(modes),
        launchAction: random.pick(actions),
        lobbyReady: random.pick([true, false, undefined]),
      }),
    tick: () => launch.tick(),
    clear: () => launch.clear(),
  }
  for (let index = 0; index < 25; index++) {
    now += random.pick([0, 10, 20, 30, 49, 50])
    const step = random.pick(['begin', 'observe', 'observe', 'tick', 'clear'])
    const result = steps[step]()
    const pending = launch.pending && { ...launch.pending }
    if (useDefaults && pending) pending.at = typeof pending.at
    log.push([step, result, pending])
  }
  return [log, Object.keys(launch)]
}

function waitDefaultLimit(module, elapsed) {
  let now = 0
  const log = []
  const launch = module.createMenuLaunch({
    clock: () => now,
    onChange: (value) => log.push(value),
  })
  launch.begin(20, 'menu')
  now = elapsed
  launch.tick()
  return log
}

export default function* menuLaunchCases() {
  for (let seed = 1; seed <= 5000; seed++)
    yield [
      `sequence ${seed}`,
      (module) => playSequence(module, seed, !(seed % 9)),
    ]
  for (const elapsed of [24999, 25000, 25001])
    yield [`limit ${elapsed}`, (module) => waitDefaultLimit(module, elapsed)]
  const query = 'new-game=1&choose-save=1&new-campaign=1&custom-game=1&mobile=1'
  for (const address of [
    `https://example.test/game/?${query}#main`,
    'https://example.test/',
    'invalid',
    undefined,
  ])
    for (const action of actions)
      yield [
        `${address} ${action}`,
        (module) => module.restartLaunchURL(address, action),
      ]
}
