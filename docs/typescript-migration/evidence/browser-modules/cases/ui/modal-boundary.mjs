import { describe, releaseScreen, series, speak } from '../../dom-inputs.mjs'
import { createRandom } from '../../inputs.mjs'
import { playScreen, takeSteps } from '../../screen-play.mjs'
import { createClock } from '../../virtual-clock.mjs'

const titles = ['<h2>Title</h2>', '<h3 id="own">Title</h3>', '']
const names = ['', '', 'aria-label="Named"', 'aria-labelledby="own"']
const closes = [
  '<button data-ui="close-sheet" data-close>x</button>',
  '<button data-ui="close-sheet" data-close disabled>x</button>',
  '',
]
const shells = [
  (inside) => `<div id="holder">${inside}</div>`,
  (inside) =>
    `<div id="mobile-app"><div class="mobile-play"></div><div id="holder">${inside}</div></div>`,
  (inside) =>
    `<div id="mobile-app" data-sheet="recruit-all"><div class="mobile-play"></div>${inside}</div>`,
  (inside) =>
    `<div id="mobile-app"><div class="mobile-play" id="holder">${inside}</div></div>`,
  (inside) => `<dialog id="holder" open>${inside}</dialog>`,
  (inside) => `<div class="MuiDialog-root"><div>${inside}</div></div>`,
]
const contracts = [
  undefined,
  undefined,
  undefined,
  null,
  { name: 'sheet', modal: true, close: '[data-ui=close-sheet]' },
  { name: 'custom', modal: true },
  { name: 'plain' },
]

const delays = [1, 100, 195, 225, 400]

function drawPanel({ pick }) {
  const name = pick(names)
  const inside = `${pick(titles)}${pick(closes)}<p>Text</p>`
  return pick([
    `<section data-panel aria-modal="true" ${name}>${inside}</section>`,
    `<section data-panel class="mobile-sheet" ${name}>${inside}</section>`,
    `<section data-panel class="session-recovery">${inside}</section>`,
    `<section data-panel>${inside}</section>`,
    `<dialog data-panel ${name}>${inside}</dialog>`,
    `<dialog data-panel ${name} open>${inside}</dialog>`,
    `<section data-panel hidden aria-modal="true">${inside}</section>`,
  ])
}

function layOutPanels() {
  const { prototype } = Element
  const native = prototype.getClientRects
  prototype.getClientRects = function getClientRects() {
    return this.dataset.flat === undefined ? [{ width: 9, height: 9 }] : []
  }
  return () => {
    prototype.getClientRects = native
  }
}

function pressKey(target, key) {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
  })
  target.dispatchEvent(event)
  return event.defaultPrevented
}

function createChanges({ app, panels, random, journal }) {
  const { next, pick } = random
  const panel = () => pick(panels)
  const holder = () => app.querySelector('#holder') ?? app
  const places = () => [
    app,
    holder(),
    app.querySelector('.mobile-play') ?? app,
    document.body,
  ]
  const onDialog = (action) => () => {
    const root = panel()
    if (root.tagName === 'DIALOG' && root.isConnected) action(root)
  }
  return [
    () => panel().toggleAttribute('hidden'),
    () => holder().toggleAttribute('hidden'),
    () => app.querySelector('.mobile-play')?.toggleAttribute('hidden'),
    () => holder().toggleAttribute('open'),
    () => panel().toggleAttribute('data-flat'),
    () => (panel().style.display = pick(['none', ''])),
    () => (panel().style.visibility = pick(['hidden', ''])),
    onDialog((root) => root.showModal()),
    onDialog((root) => root.show?.()),
    onDialog((root) => root.close(pick([undefined, 'done']))),
    onDialog((root) => root.toggleAttribute('open')),
    () => panel().remove(),
    () => pick(places()).append(panel()),
    () => holder().remove(),
    () => panel().querySelector('button')?.toggleAttribute('disabled'),
    () => panel().querySelector('button')?.remove(),
    () => {
      const shell = app.querySelector('#mobile-app')
      if (shell) shell.dataset.sheet = pick(['', 'recruitment-summary'])
    },
    () => {
      const prevent = (event) => event.preventDefault()
      if (next(2)) panel().addEventListener('cancel', prevent, { once: true })
    },
    () => journal.push(pressKey(document.activeElement, pick(['Escape', 'a']))),
  ]
}

function playPanels(module, seed, clock) {
  const random = createRandom(seed)
  const { next, pick } = random
  const inside = Array.from({ length: 1 + next(3) }, () => drawPanel(random))
  return playScreen(
    pick(shells)(inside.join('')),
    async ({ stage, journal }) => {
      const restore = layOutPanels()
      const [...panels] = stage.querySelectorAll('[data-panel]')
      const boundaries = new Map()
      for (const name of ['click', 'cancel', 'close'])
        stage.addEventListener(
          name,
          ({ target }) => journal.push([name, target.tagName, target.id]),
          true,
        )
      const use = () => {
        speak(random)
        const root = pick(panels)
        const contract = pick(contracts)
        const boundary =
          contract === undefined
            ? module.useModalBoundary(root)
            : module.useModalBoundary(root, contract)
        const known = boundaries.get(root)
        journal.push([
          boundary === undefined,
          boundary === known,
          boundary?.open,
          Object.hasOwn(root, 'showModal'),
        ])
        if (boundary) boundaries.set(root, boundary)
      }
      const changes = createChanges({ app: stage, panels, random, journal })
      const change = () => pick(changes)()
      const escape = () => {
        const root = pick(panels)
        journal.push(pressKey(root, 'Escape'))
      }
      const force = () => {
        const [...opened] = boundaries.values()
        if (opened.length) pick(opened).setOpen(next(2) === 0)
      }
      const wait = () => clock.runUntil(clock.now + pick(delays))
      const look = () => {
        journal.push(
          panels.map((root) => [
            boundaries.get(root)?.open,
            root.isConnected,
            Object.hasOwn(root, 'showModal'),
          ]),
          describe(document.body),
        )
      }
      try {
        for (const root of panels)
          if (next(4)) {
            const boundary = module.useModalBoundary(root)
            if (boundary) boundaries.set(root, boundary)
          }
        look()
        await takeSteps(20, random, [
          ...[use, use, use, change, change, change, change, change],
          ...[escape, escape, force, look, look, look, wait, wait, wait],
        ])
        await clock.runUntil(clock.now + 9000)
        look()
      } finally {
        for (const boundary of boundaries.values()) boundary.dispose()
        restore()
      }
    },
    { performance: { now: () => clock.now } },
  )
}

async function play(module, seed) {
  const clock = createClock()
  const restore = clock.install({
    setInterval: () => 0,
    clearInterval: () => {},
    requestAnimationFrame: (action) => clock.plan(16, action),
  })
  try {
    return await playPanels(module, seed, clock)
  } finally {
    restore()
  }
}

export default function* modalBoundaryCases() {
  yield* series(500, play)
  yield ['release', (module, address) => releaseScreen(new URL('..', address))]
}
