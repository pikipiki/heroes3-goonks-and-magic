import { describe, onStage, releaseScreen, speak } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'

const root = '/home/web_user/.local/share/vcmi/Saves'
const files = [
  ['Orrin.vsgm1', { size: 5, mtime: 20 }],
  ['kyrre.VSGM1', { size: 5, mtime: new Date(30) }],
  ['goonk-online-auto.vsgm1', { size: 5, mtime: 90 }],
  ['empty.vsgm1', { size: 0, mtime: 99 }],
  ['same.vsgm1', { size: 5, mtime: 20 }],
  ['undated.vsgm1', { size: 5 }],
  ['notes.txt', { size: 5, mtime: 99 }],
  ['broken.vsgm1', null],
]
const delays = [1, 900, 1799, 1800, 30000, 60000, 60001]
const requests = [
  '',
  '?choose-save=1',
  '?choose-save=0',
  '?new-game=1&keep=1',
  '?new-campaign=1&new-game=1',
  '?skip-autoresume',
  '?custom-game=[4,2,72,1,0]',
  '?custom-game=[4,5,72,1,0]',
  '?custom-game=[9,2,72,1,0]',
  '?custom-game=[1,1,72,1,0]',
  '?custom-game=[4,0,72,1,0]',
  '?custom-game=[4,2,73,1,0]',
  '?custom-game=[4,2,72,1]',
  '?custom-game=[4,2,72,1,0.5]',
  '?custom-game={"length":5}',
  '?custom-game=broken',
  '?match=room',
]

const saves = (names) => ({
  readdir: () => names.map(([name]) => name),
  stat: (path) => {
    const [, stat] = files.find(([name]) => path === `${root}/${name}`)
    if (!stat) throw new Error('missing file')
    return stat
  },
})

function createState({ next, pick }) {
  const entry = (name, index) => ({
    index,
    file: pick([undefined, `C:\\Saves\\${name}.VSGM1`, `a/b/${name}.vsgm1`]),
    name,
    scenario: pick([undefined, 'Scenario & <b>']),
  })
  return {
    mode: pick([
      'menu',
      'menu',
      'load',
      'load',
      'load',
      'lobby',
      'lobby',
      'dialog',
      'map',
      'connecting',
      undefined,
    ]),
    lobbyReady: next(4) > 0,
    customMap: pick([undefined, true]),
    selectedIndex: next(3),
    day: next(12) ? undefined : 0,
    heroId: next(20) ? undefined : 4,
    townId: next(20) ? undefined : 0,
    maps: pick([
      undefined,
      ['ORRIN', 'kyrre', 'other'].map(entry),
      ['ORRIN', 'kyrre', 'other'].map(entry),
      [entry('other', 0)],
    ]),
  }
}

const resuming = ({ next }) => ({
  mode: 'load',
  lobbyReady: true,
  selectedIndex: next(2),
  maps: [
    { index: 0, name: 'Orrin', scenario: 'Scenario & <b>' },
    { index: 1, name: 'kyrre' },
  ],
})

function chooseSaves({ next }) {
  if (!next(9))
    return () => {
      throw new Error('storage')
    }
  if (!next(9)) return () => []
  return () => [
    { name: 'goonk-online-auto', modified: 9 },
    { name: 'kyrre', modified: 5 },
    { name: 'orrin', modified: 2 },
  ]
}

function playRecovery(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  const journal = []
  const note = (name) => (value) => journal.push([name, value])
  let now = 0
  speak(random)
  const recovery = module.createSessionRecovery({
    listSaves: chooseSaves(random),
    command: (...order) => {
      journal.push(order)
      if (!next(40)) throw new RangeError('engine')
    },
    clock: () => now,
    ...pick([
      {},
      {},
      { manual: true },
      { newGame: true },
      { campaign: true },
      { hosted: true },
      { skipResume: true },
      { custom: [4, 2, 72, 1, 0] },
      { custom: [4, 2, 72, 1, 0] },
    ]),
    ...(next(9) && {
      onStatus: note('status'),
      onRestart: note('restart'),
      onMenu: note('menu'),
    }),
  })
  const steps = [
    () => recovery.update(createState(random)),
    () => recovery.update(createState(random)),
    () => recovery.update(resuming(random)),
    () => recovery.update(resuming(random)),
    () => recovery.update(resuming(random)),
    () => recovery.tick(),
    () => next(4) || recovery.wake(),
    () => next(3) || journal.push(recovery.dismiss()),
    () => {
      now += pick(delays)
    },
    () => {
      now += pick(delays)
    },
  ]
  if (next(6)) recovery.update({ mode: 'menu' })
  for (let turn = 0; turn < 40; turn++) {
    try {
      pick(steps)()
    } catch (error) {
      journal.push(error.name)
    }
    journal.push([recovery.phase, recovery.intercept])
  }
  return journal
}

function createWindow(random, journal, search) {
  const { pick } = random
  const url = new URL(`https://goonk.test/game.html${search}`)
  const timers = new Map()
  return Object.assign(new EventTarget(), {
    timers,
    location: {
      href: url.href,
      replace: (address) => journal.push(['replace', address]),
    },
    history: {
      replaceState: (...entry) => journal.push(['history', ...entry]),
    },
    goonkHostedAlerts: pick([undefined, {}]),
    Module: pick([
      undefined,
      {},
      {
        FS: saves(files),
        _vcmiMobileCommand: (...order) => journal.push(order),
      },
      {
        FS: saves(files),
        _vcmiMobileCommand: (...order) => journal.push(order),
      },
    ]),
    setInterval: (action, period) => {
      journal.push(['interval', period])
      timers.set(1, action)
      return 1
    },
    clearInterval: (timer) => {
      journal.push(['stop', timer])
      timers.delete(timer)
    },
  })
}

const isolate = (win, journal) => {
  win.addEventListener('goonk-state', ({ detail }) =>
    journal.push(['reached', detail?.mode]),
  )
}

async function playInstallation(module, seed, address) {
  const random = createRandom(seed)
  const { next, pick } = random
  const journal = []
  const win = createWindow(random, journal, pick(requests))
  const nativeNow = Date.now
  let now = 0
  Date.now = () => now
  speak(random)
  try {
    return await onStage('', async () => {
      const installed = module.installSessionRecovery({ win, doc: document })
      const dialog = document.querySelector('.session-recovery')
      const announce = (detail) =>
        win.dispatchEvent(new CustomEvent('goonk-state', { detail }))
      const press = (key) =>
        dialog.dispatchEvent(
          new KeyboardEvent('keydown', { key, bubbles: true }),
        )
      const listen = () => journal.push('key reached')
      document.body.addEventListener('keydown', listen)
      isolate(win, journal)
      const steps = [
        () => announce(createState(random)),
        () => announce(createState(random)),
        () => announce(resuming(random)),
        () => announce(resuming(random)),
        () => announce(resuming(random)),
        () => win.timers.get(1)?.(),
        () => next(2) || dialog.querySelector('button')?.click(),
        () =>
          next(3) ||
          dialog.dispatchEvent(new Event('cancel', { cancelable: true })),
        () => press(pick(['Escape', 'a'])),
        () => win.dispatchEvent(new Event('pageshow')),
        () => document.dispatchEvent(new Event('visibilitychange')),
        () => {
          now += pick(delays)
        },
        () => {
          now += pick(delays)
        },
      ]
      if (next(6)) announce({ mode: 'menu' })
      for (let turn = 0; turn < 24; turn++) {
        pick(steps)()
        journal.push([
          installed.recovery.phase,
          win.goonkSessionRecovery,
          describe(document.body),
        ])
      }
      installed.dispose()
      announce({ mode: 'menu' })
      journal.push(document.body.outerHTML)
      document.body.removeEventListener('keydown', listen)
      return journal
    })
  } finally {
    Date.now = nativeNow
    await releaseScreen(address)
  }
}

export default function* recoveryCases() {
  for (let count = 0; count <= files.length; count++)
    yield [
      `saves ${count}`,
      (module) => module.listLocalSaves(saves(files.slice(0, count))),
    ]
  for (const storage of [undefined, {}, saves([['ghost.vsgm1']])])
    yield [`storage ${storage}`, (module) => module.listLocalSaves(storage)]
  for (let seed = 1; seed <= 600; seed++)
    yield [`recovery ${seed}`, (module) => playRecovery(module, seed)]
  for (let seed = 1; seed <= 300; seed++)
    yield [
      `installation ${seed}`,
      (module, address) => playInstallation(module, seed, address),
    ]
}
