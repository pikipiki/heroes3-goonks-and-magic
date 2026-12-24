import { describe, onStage, send, series, speak } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'

function createState({ next, pick }) {
  const unit = () => ({
    id: next(140),
    key: pick(['core:pikeman', undefined]),
    name: pick(['Pikeman', 'A <b>"&\'', undefined, null]),
    built: pick([true, false, undefined]),
  })
  const row = () => ({
    forms: pick([
      undefined,
      [],
      ...[1, 2, 3].map((length) => Array.from({ length }, unit)),
    ]),
    count: next(90),
    growth: pick([undefined, null, 0, 7, 1.5]),
    summoned: pick([undefined, true, false]),
  })
  const town = (townId) => ({
    id: townId,
    name: pick(['Castle', '<Goonk> & co', undefined]),
    weeklyRecruits: pick([
      undefined,
      Array.from({ length: next(5) }, row),
      Array.from({ length: 3 }, row),
    ]),
  })
  return {
    weeklyRecruitsReady: pick([true, true, true, true, false, undefined]),
    day: pick([undefined, 0, 1, 6, 7, 8, 30]),
    armyTownId: pick([undefined, 1, 2, 3, 9]),
    monsterWeekDetails: pick([undefined, '', 'Week of <the> Imp']),
    towns: pick([
      undefined,
      [],
      ...[1, 2, 3].map((length) =>
        Array.from({ length }, (_, index) => town(index + 1)),
      ),
    ]),
  }
}

function play(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  speak(random)
  return onStage('<div></div><select></select>', (stage) => {
    const [body, outside] = stage.children
    const panel = module.createWeeklyRecruits(body)
    let state = createState(random)
    const journal = []
    let scroll = 0
    Object.defineProperty(body, 'scrollTop', {
      get: () => scroll,
      set: (value) => journal.push(['scroll', (scroll = value)]),
    })
    const watchFocus = ({ target }) =>
      target instanceof HTMLSelectElement && journal.push('focus')
    stage.addEventListener('focusin', watchFocus)
    const steps = [
      () => panel.open(state),
      () => panel.update(state),
      () => {
        state = createState(random)
        panel.update(state)
      },
      () => speak(random),
      () => (body.scrollTop = next(50)),
      () => body.querySelector('select')?.focus(),
      () => outside.focus(),
      () => {
        const selector = body.querySelector('select')
        if (!selector) return
        selector.selectedIndex = next(selector.options.length)
        send(selector, 'change')
      },
    ]
    for (let step = 0; step < 12; step++) {
      pick(steps)()
      journal.push(body.scrollTop, describe(stage))
    }
    return journal
  })
}

export default () => series(500, play)
