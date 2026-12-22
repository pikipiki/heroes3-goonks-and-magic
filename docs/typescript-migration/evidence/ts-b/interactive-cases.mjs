import { createRandom, oddValues, StubImage } from './inputs.mjs'

const modes =
  'menu connecting lobby load campaign campaign-scenario campaign-intro campaign-loading map town battle dialog other'.split(
    ' ',
  )
const actions = [20, 23, 47, 99, ...oddValues]

function runLaunch(module, seed, useDefaults) {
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
    now += random.next(40)
    const step = random.pick(['begin', 'observe', 'observe', 'tick', 'clear'])
    const result = steps[step]()
    const pending = launch.pending && { ...launch.pending }
    if (useDefaults && pending) pending.at = typeof pending.at
    log.push([step, result, pending])
  }
  return [log, Object.keys(launch)]
}

function* menuLaunch() {
  for (let seed = 1; seed <= 5000; seed++)
    yield [`sequence ${seed}`, (module) => runLaunch(module, seed, !(seed % 9))]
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

const warm = (name) => [
  name,
  async (module) => {
    StubImage.log = []
    StubImage.failures = 0
    globalThis.Image = StubImage
    const first = module[name]()
    const results = await first
    return [first === module[name](), results, StubImage.log]
  },
]

function* setupIcons() {
  for (const level of [...oddValues, 3, 4, 5, 99, {}, [2]])
    yield [String(level), (module) => module.difficultyIcon(level)]
  yield warm('warmSetupChoiceIcons')
}

function* townIcons() {
  const keys =
    'hall armies build heroes market guild ballista ammo tent ammoCart core:firstAidTent first-aid TENT cartography'.split(
      ' ',
    )
  for (const key of [...keys, ...oddValues]) {
    yield [`action ${key}`, (module) => module.townActionIcon(key)]
    yield [`machine ${key}`, (module) => module.townWarMachineIcon({ key })]
  }
  for (const machine of [undefined, null, {}])
    yield [String(machine), (module) => module.townWarMachineIcon(machine)]
  yield warm('warmTownActionIcons')
}

function* contracts() {
  yield ['screenContracts', (module) => module.screenContracts]
  yield ['screenSelector', (module) => module.screenSelector]
  yield [
    'screenContract',
    (module) =>
      [...module.screenContracts, { selector: 'none' }].map(({ selector }) =>
        module.screenContract({
          matches: (tested) => tested === selector || tested === 'dialog',
        }),
      ),
  ]
}

const settled = () => new Promise((done) => setImmediate(done))

async function runRadar(module, seed) {
  const random = createRandom(seed)
  const log = (globalThis.radarLog = [])
  const callbacks = []
  globalThis.ResizeObserver = class {
    constructor(callback) {
      callbacks.push(callback)
      this.callback = callback
    }
    observe(host) {
      log.push(['observe', host.name])
      if (seed % 2) this.callback()
    }
    disconnect() {
      log.push(['disconnect'])
    }
  }
  const hosts = ['first', 'second'].map((name) => ({
    name,
    isConnected: true,
    clientWidth: 10,
    clientHeight: 20,
  }))
  const disposers = []
  for (let index = 0; index < 14; index++) {
    const host = random.pick(hosts)
    const step = random.next(6)
    if (step < 2)
      disposers.push(module.useRadarChart(host, { index, height: 'replaced' }))
    else if (step === 2) callbacks.at(-1)?.()
    else if (step === 3) host.isConnected = !host.isConnected
    else if (step === 4)
      host[random.pick(['clientWidth', 'clientHeight'])] = random.next(3)
    else disposers.at(random.next(disposers.length))?.()
    log.push(['step', step])
    if (random.next(2)) await settled()
  }
  await settled()
  return log
}

function* radar() {
  for (let seed = 1; seed <= 2000; seed++)
    yield [`sequence ${seed}`, (module) => runRadar(module, seed)]
}

export const interactiveCases = {
  'menu-launch': menuLaunch,
  'setup-choice-icons': setupIcons,
  'town-action-icons': townIcons,
  'ui/contracts': contracts,
  'ui/radar-chart': radar,
}
