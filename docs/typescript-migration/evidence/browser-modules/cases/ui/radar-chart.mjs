import '../../dom-environment.mjs'
import { onStage, releaseScreen, series } from '../../dom-inputs.mjs'
import { createRandom } from '../../inputs.mjs'
import { settleScreen } from '../../screen-play.mjs'
import { stubGlobals } from '../../virtual-clock.mjs'

const metrics = ['Attack', 'Defense', 'Speed'].map((name) => ({ name, max: 9 }))

const createModel = ({ next }) => ({
  metrics,
  label: `Model ${next(99)}`,
  series: [{ id: 'now', label: 'Now', data: metrics.map(() => next(9)) }],
})

function setSize(host, { pick }) {
  const [clientWidth, clientHeight] = pick([
    [320, 240],
    [320, 300],
    [0, 240],
    [320, 0],
  ])
  for (const [name, value] of Object.entries({ clientWidth, clientHeight }))
    Object.defineProperty(host, name, { configurable: true, value })
}

const drawnBy = (host) => {
  const [chart] = host.querySelectorAll('svg')
  return [
    host.childElementCount,
    host.textContent,
    chart?.getAttribute('height'),
    chart?.querySelectorAll('path').length,
    [...host.querySelectorAll('path')].map((path) => path.getAttribute('d')),
  ]
}

function play(module, seed, address) {
  const random = createRandom(seed)
  const { next, pick } = random
  const journal = []
  const observers = []
  const restore = stubGlobals({
    ResizeObserver: class {
      constructor(report) {
        this.report = report
        observers.push(this)
      }
      observe(element) {
        journal.push(['observe', element.id])
      }
      unobserve() {}
      disconnect() {
        journal.push('disconnect')
      }
    },
  })
  return onStage('<div id="one"></div><div id="two"></div>', async (stage) => {
    const hosts = [...stage.children]
    const disposals = []
    const model = createModel(random)
    for (const host of hosts) setSize(host, random)
    const draw = () => {
      const host = pick(hosts)
      const shown = pick([model, createModel(random)])
      disposals.push(module.useRadarChart(host, shown))
    }
    const steps = [
      draw,
      draw,
      () => {
        draw()
        draw()
      },
      () => {
        draw()
        disposals.at(-1)()
      },
      () => setSize(pick(hosts), random),
      () => pick(observers)?.report([]),
      () => pick(disposals)?.(),
      () => {
        const host = pick(hosts)
        if (host.isConnected) host.remove()
        else stage.append(host)
      },
    ]
    try {
      for (let step = 0; step < 14; step++) {
        pick(steps)()
        if (next(4)) await settleScreen()
        journal.push(hosts.map(drawnBy))
      }
      await settleScreen()
      for (const dispose of disposals) dispose()
      await settleScreen()
      journal.push(hosts.map(drawnBy))
      return journal
    } finally {
      restore()
      await releaseScreen(address)
    }
  })
}

export default function* radarChartCases() {
  yield* series(150, play)
}
