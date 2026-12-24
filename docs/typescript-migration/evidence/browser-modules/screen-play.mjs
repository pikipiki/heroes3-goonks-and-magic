import { onStage, send } from './dom-inputs.mjs'
import { StubImage } from './inputs.mjs'
import { settle, stubGlobals } from './virtual-clock.mjs'

const nameOf = (value) =>
  value instanceof Element
    ? [value.tagName, value.width, value.height, value.src]
    : typeof value === 'object' && value
      ? value.name
      : value

export function recordedContext(canvas, journal) {
  const answers = {
    getTransform: () => ({ a: 2, b: 0, c: 0, d: 1.5 }),
    measureText: (text) => ({ width: String(text).length * 5 }),
    getImageData: () => ({ data: new Uint8ClampedArray(4) }),
  }
  const settings = { canvas, font: '10px sans-serif' }
  let changed = new Set()
  return new Proxy(settings, {
    get: (target, name) =>
      name in target
        ? target[name]
        : (...values) => {
            if (name === 'save' || name === 'restore') changed = new Set()
            journal.push([name, canvas?.width, ...values.map(nameOf)])
            return answers[name]?.(...values)
          },
    set(target, name, value) {
      if (target[name] !== value || !changed.has(name))
        journal.push([name, value])
      changed.add(name)
      target[name] = value
      return true
    },
  })
}

function installScreen(journal) {
  const { prototype: canvas } = HTMLCanvasElement
  const { prototype: dialog } = HTMLDialogElement
  const { prototype: element } = Element
  const kept = [
    [canvas, 'getContext'],
    [dialog, 'showModal'],
    [dialog, 'close'],
    [element, 'getBoundingClientRect'],
  ].map(([owner, name]) => [
    owner,
    name,
    Object.getOwnPropertyDescriptor(owner, name),
  ])
  canvas.getContext = function getContext() {
    return recordedContext(this, journal)
  }
  dialog.showModal = function showModal() {
    journal.push(['showModal', this.className])
    this.open = true
  }
  dialog.close = function close(value) {
    journal.push(['close', value])
    if (value !== undefined) this.returnValue = value
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
  element.getBoundingClientRect = function getBoundingClientRect() {
    const { box } = this.dataset
    const [left, top, width, height] = box ? JSON.parse(box) : [10, 20, 100, 80]
    const right = left + width
    return { left, top, width, height, right, bottom: top + height }
  }
  return () => {
    for (const [owner, name, descriptor] of kept)
      if (descriptor) Object.defineProperty(owner, name, descriptor)
      else delete owner[name]
  }
}

export class QuietImage extends StubImage {
  addEventListener() {}
}

class QuietObserver {
  observe() {}
  disconnect() {}
}

export const playScreen = (markup, action, values = {}) => {
  const journal = []
  const time = { now: 1000 }
  const releaseScreen = installScreen(journal)
  const releaseGlobals = stubGlobals({
    performance: { now: () => time.now },
    innerHeight: 600,
    devicePixelRatio: 2,
    ResizeObserver: QuietObserver,
    ...values,
  })
  const noteError = () => journal.push('page error')
  window.addEventListener('error', noteError)
  const release = () => {
    window.removeEventListener('error', noteError)
    releaseGlobals()
    releaseScreen()
  }
  return onStage(markup, async (stage) => {
    try {
      await action({ stage, journal, time })
      await settleScreen()
      return journal
    } finally {
      release()
    }
  })
}

const values = ['0', '1', '2', '3', '5', '10', '']

export function pressSomething(stage, { pick }) {
  const [...controls] = stage.querySelectorAll('button,input,select,a')
  if (!controls.length) return
  const control = pick(controls)
  if (control instanceof HTMLSelectElement) {
    const [...options] = control.options
    if (options.length) control.value = pick(options).value
    send(control, 'change')
  } else if (control.type === 'range') {
    control.value = pick(values)
    send(control, 'input')
  } else control.click()
}

export async function settleScreen() {
  for (let turn = 0; turn < 6; turn++) await settle()
}

export async function takeSteps(count, random, steps) {
  await settleScreen()
  for (let step = 0; step < count; step++) {
    await random.pick(steps)()
    await settleScreen()
  }
}
