import { openPage, sendEvent } from './page-fixture.mjs'

const markup = `<header class="mobile-top"><button id="one"><i>1</i></button>
<button id="two">2</button></header>
<main id="root" data-mode="battle"><nav class="mobile-nav">
<button id="three"><i id="inner">3</i></button><button id="four" disabled>4</button>
<button id="five" data-direct-press="true">5</button>
<button id="six" data-native-click>6</button>
<button id="seven" data-ui-accordion-summary>7</button></nav>
<button id="eight">8</button><label id="label">choice<input id="choice" type="radio"></label>
<label id="empty">none</label><p id="text">text</p></main><p id="outside">out</p>`
const pointerTypes = ['touch', 'touch', 'pen', 'mouse', '']
const types = [
  ...Array(5).fill('pointerdown'),
  ...Array(5).fill('pointerup'),
  ...Array(4).fill('click'),
  'mousedown',
  'pointercancel',
  'lostpointercapture',
  'keydown',
  'pointermove',
  'mousemove',
  'mouseup',
  'touchstart',
  'touchmove',
  'touchend',
  'wheel',
]

function measureSurfaces({ window, journal, shift, everything, refused }) {
  const capture = (name) =>
    function record(pointerId) {
      journal.push([name, this.id, pointerId])
      if (refused) throw new window.DOMException('No pointer', 'NotFoundError')
      return name !== 'has' || pointerId === 1
    }
  Object.assign(window.Element.prototype, {
    setPointerCapture: capture('capture'),
    releasePointerCapture: capture('release'),
    hasPointerCapture: capture('has'),
    getBoundingClientRect() {
      const order = everything.indexOf(this.closest('button') ?? this)
      const left = order * 100 + shift.left
      return {
        left,
        top: shift.top,
        right: left + 80,
        bottom: shift.top + 40,
        width: 80,
        height: 40,
      }
    },
  })
}

function createChanges({ window, document, root, shift, buttons, random }) {
  return () => {
    const button = random.pick(buttons)
    random.pick([
      () => (shift.left += random.pick([3, 6, 7, -5])),
      () => (shift.top += random.pick([3, 6, 7, -5])),
      () => (shift.left = shift.top = 0),
      () => (button.disabled = !button.disabled),
      () => root.append(button),
      () => button.remove(),
      () => (root.dataset.mode = random.pick(['battle', 'map'])),
      () => (root.dataset.sheet = random.pick(['', 'build'])),
      () => window.dispatchEvent(new window.Event('blur')),
      () => window.dispatchEvent(new window.Event('orientationchange')),
      () => document.dispatchEvent(new window.Event('visibilitychange')),
      () => window.dispatchEvent(new window.Event('resize')),
    ])()
  }
}

function createGestures({
  send,
  change,
  advance,
  document,
  everything,
  buttons,
  random,
}) {
  const press = () => {
    const target = random.pick(everything)
    for (const type of ['pointerdown', 'pointerup', 'mousedown', 'click']) {
      advance(random.pick([0, 0, 50, 899, 900, 999, 1000]))
      if (random.next(9) === 0) change()
      send(type, random.next(6) ? target : random.pick(everything))
    }
  }
  const useKeyboard = () => {
    const target = random.pick(buttons)
    for (const type of ['pointerdown', 'pointerup'])
      send(type, random.next(3) ? target : random.pick(everything))
    advance(random.pick([0, 0, 1, 999, 1000]))
    if (random.next(5)) send('keydown', target)
    send('click', target, { detail: 0, pointerType: '' }, true)
  }
  const choose = () => {
    const contact = { clientX: 20, isPrimary: true, button: 0 }
    const labels = document.querySelectorAll('label')
    send('pointerdown', random.pick(labels), contact)
    if (random.next(3) === 0)
      send(random.pick(['pointercancel', 'keydown']), random.pick(everything))
    for (let clicks = 0; clicks < 2; clicks++)
      send('click', random.pick(everything), {
        detail: 1,
        clientX: random.pick([20, 32, 33]),
      })
  }
  return [press, press, useKeyboard, choose]
}

export function createPressPage(random) {
  let now = 0
  const journal = []
  const page = openPage(markup)
  const { window, document } = page
  const [root] = document.getElementsByTagName('main')
  root.prepend(document.querySelector('header'))
  const shift = { left: 0, top: 0 }
  const everything = [...document.body.querySelectorAll('*')]
  const refused = random.next(6) === 0
  measureSurfaces({ window, journal, shift, everything, refused })
  let under = null
  document.elementFromPoint = () => under
  for (const element of [document, root, ...everything])
    for (const type of new Set(types))
      element.addEventListener(type, () =>
        journal.push(['reached', type, element.id ?? 'document']),
      )
  window.addEventListener('goonk-second-touch', () => journal.push('second'))
  const buttons = [...document.querySelectorAll('button')]
  let last = buttons[0]
  const send = (type, target, exact = {}, trusted = random.next(2) === 0) => {
    if (type === 'pointerdown') last = target
    const order = everything.indexOf(target.closest('button') ?? target)
    under = random.next(8) ? target : random.pick([null, ...everything])
    const drift = random.pick([0, 0, 0, 0, 5, 12, 13, 14, 15, 60])
    const fields = {
      pointerId: random.next(7) ? 1 : 2,
      isPrimary: random.next(9) > 0,
      button: random.next(12) ? 0 : 2,
      clientX: order * 100 + 20 + drift,
      clientY: 20,
      detail: random.pick([0, 0, 1, 1, 2]),
      pointerType: random.pick(pointerTypes),
      key: random.pick(['Enter', ' ', 'a']),
      ...exact,
    }
    journal.push([
      type,
      target.id,
      sendEvent(window, target, type, fields, trusted),
      page.failures.length,
    ])
  }
  const change = createChanges({
    window,
    document,
    root,
    shift,
    buttons,
    random,
  })
  const sendAny = () =>
    send(random.pick(types), random.next(3) ? last : random.pick(everything))
  const gestures = createGestures({
    send,
    change,
    advance: (time) => (now += time),
    document,
    everything,
    buttons,
    random,
  })
  const step = () => {
    now += random.pick([0, 1, 50, 300, 899, 900, 999, 1000, 1500])
    random.pick([sendAny, sendAny, sendAny, change, ...gestures])()
  }
  return { ...page, root, buttons, journal, step, clock: () => now }
}
