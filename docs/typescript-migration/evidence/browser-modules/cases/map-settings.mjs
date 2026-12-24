import { combinations, createRandom, oddValues } from '../inputs.mjs'

const times = [200, 150, 100, 50, 25, 0, 75, -1, '150', NaN, undefined, null]
const hidden = [true, false, 'true', 1, undefined]
const texts = [
  '{"moveTime":50,"hideEnemyMoves":true}',
  '{"moveTime":50,"hideEnemyMoves":true,"more":1}',
  '{"moveTime":51,"hideEnemyMoves":true}',
  '{"moveTime":0,"hideEnemyMoves":false}',
  '[]',
  'null',
  '7',
  '{',
]

function openStore(random, log) {
  const saved = random.pick([...texts, null, undefined])
  const refusal = random.pick(['none', 'none', 'none', 'read', 'write'])
  const act = (name, result) => {
    if (refusal === name) throw new Error(name)
    return result
  }
  return {
    getItem: (key) => (log.push(['read', key]), act('read', saved)),
    setItem: (key, text) => (log.push(['write', key, text]), act('write')),
  }
}

function playSequence(module, seed) {
  const random = createRandom(seed)
  const log = []
  const settings = module.createMapSettings({
    send: (value) => log.push(['send', { ...value }]),
    storage: openStore(random, log),
  })
  for (let index = 0; index < 14; index++) {
    if (random.next(3)) {
      const native = random.next(12)
        ? { moveTime: random.pick(times), enemyMoveTime: random.pick(times) }
        : random.pick([undefined, null, {}])
      log.push(['observe', settings.observe(native)])
    } else {
      const patch = { moveTime: random.pick(times) }
      if (random.next(2)) patch.hideEnemyMoves = random.pick(hidden)
      log.push(['change', settings.change(patch)])
    }
    log.push(settings.current)
  }
  return [log, Object.keys(settings)]
}

function confirmChange(module, moveTime, hideEnemyMoves) {
  const log = []
  const settings = module.createMapSettings({
    send: (value) => log.push({ ...value }),
    storage: { getItem: () => null, setItem() {} },
  })
  settings.observe({ moveTime: 150, enemyMoveTime: 150 })
  log.push(settings.change({ moveTime, hideEnemyMoves }))
  for (const enemyMoveTime of [150, -1, moveTime]) {
    settings.observe({ moveTime, enemyMoveTime })
    log.push(settings.current)
  }
  return log
}

export default function* mapSettingsCases() {
  const values = [...oddValues, ...texts, [], {}]
  for (const value of values)
    yield [`parse ${String(value)}`, (module) => module.parseMapSettings(value)]
  for (const value of combinations({ moveTime: times, hideEnemyMoves: hidden }))
    yield ['parse fields', (module) => module.parseMapSettings(value)]
  for (let seed = 1; seed <= 4000; seed++)
    yield [`sequence ${seed}`, (module) => playSequence(module, seed)]
  for (const time of times)
    for (const hide of [true, false])
      yield [
        `confirm ${time} ${hide}`,
        (module) => confirmChange(module, time, hide),
      ]
  yield [
    'without options',
    (module) => {
      const settings = module.createMapSettings()
      const before = settings.current
      settings.observe({ moveTime: 100, enemyMoveTime: -1 })
      return [before, settings.current, settings.change({ moveTime: 1 })]
    },
  ]
  yield [
    'without storage',
    (module) => {
      const sent = []
      const settings = module.createMapSettings({
        send: (value) => sent.push(value),
      })
      settings.observe({ moveTime: 100, enemyMoveTime: 100 })
      return [settings.change({ moveTime: 50 }), sent, settings.current]
    },
  ]
}
