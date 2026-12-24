import { onStage, series } from '../../dom-inputs.mjs'
import { createRandom } from '../../inputs.mjs'
import { stubGlobals } from '../../virtual-clock.mjs'

const markup = `<div class="outer" style="overflow-y:auto"><div class="plain"><div class="inner" style="overflow-y:scroll">
<form><input type="radio" name="one"><input type="text"><button>Go</button></form></div></div></div>`
const keys = [' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a']
const sizes = [100, 101, 102, 400]

function drag(target, name, points) {
  const event = new Event(name, { bubbles: true })
  const [point] = points
  if (name === 'touchmove') event.touches = points
  else Object.assign(event, point)
  target.dispatchEvent(event)
}

function sizeOf(node) {
  const size = { scrollHeight: 400, scrollWidth: 400, clientHeight: 100 }
  for (const name of Object.keys(size))
    Object.defineProperty(node, name, { get: () => size[name] })
  return size
}

function play(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  let frames = []
  const release = stubGlobals({
    requestAnimationFrame: (action) => frames.push(action),
  })
  return onStage(markup, (stage) => {
    const form = stage.querySelector('form')
    const scrollers = [...stage.querySelectorAll('div')]
    const nodes = scrollers.map((node) => [node, sizeOf(node)])
    const anchor = module.createScrollAnchor(form)
    const journal = []
    const look = (name) =>
      journal.push([
        name,
        ...scrollers.map((node) => [node.scrollTop, node.scrollLeft]),
      ])
    const point = () => ({ clientX: next(12), clientY: next(12) })
    const scroll = () => {
      const node = pick(scrollers)
      node.scrollTop = next(300)
      node.scrollLeft = next(300)
    }
    const steps = {
      begin: () => anchor.begin(),
      restore: () => anchor.restore(),
      frame() {
        const due = frames
        frames = []
        for (const action of due) action()
      },
      scroll,
      wander: scroll,
      press: () => drag(form, 'pointerdown', [point()]),
      move: () => drag(form, 'pointermove', [point()]),
      touch: () => drag(form, 'touchmove', next(5) ? [point()] : []),
      wheel: () => form.dispatchEvent(new Event('wheel')),
      key: () =>
        pick([...form.elements]).dispatchEvent(
          new KeyboardEvent('keydown', { key: pick(keys), bubbles: true }),
        ),
      resize: () =>
        (pick(nodes)[1][pick(['scrollHeight', 'scrollWidth'])] = pick(sizes)),
      moveForm: () =>
        form.isConnected ? form.remove() : scrollers[2].append(form),
      overflow: () =>
        (pick(scrollers).style.overflowY = pick(['auto', 'hidden'])),
    }
    try {
      for (let step = 0; step < 60; step++) {
        const name = pick(Object.keys(steps))
        steps[name]()
        look(name)
      }
      return journal
    } finally {
      release()
    }
  })
}

const distances = [
  [8, 0],
  [9, 0],
  [0, -9],
  [6, 6],
]
const changes = [-2, -1, 0, 1, 2]

function* scenes() {
  for (const name of ['pointermove', 'touchmove'])
    for (const [clientX, clientY] of distances)
      yield {
        label: `${name} ${clientX} ${clientY}`,
        act({ form }) {
          drag(form, 'pointerdown', [{ clientX: 20, clientY: 30 }])
          drag(form, name, [
            { clientX: 20 + clientX, clientY: 30 + clientY },
            { clientX: 0, clientY: 0 },
          ])
        },
      }
  yield {
    label: 'touch without points',
    act({ form }) {
      drag(form, 'pointerdown', [{ clientX: 0, clientY: 0 }])
      drag(form, 'touchmove', [])
    },
  }
  yield {
    label: 'move without press',
    act({ form, anchor }) {
      anchor.begin()
      drag(form, 'pointermove', [{ clientX: 90, clientY: 90 }])
    },
  }
  for (const key of keys)
    yield {
      label: `key ${key}`,
      act: ({ form }) =>
        form.elements[0].dispatchEvent(
          new KeyboardEvent('keydown', { key, bubbles: true }),
        ),
    }
  for (const name of ['scrollHeight', 'scrollWidth'])
    for (const change of changes)
      yield {
        label: `${name} ${change}`,
        act: ({ form }) => drag(form, 'pointerdown', [{}]),
        later: ({ size }) => (size[name] += change),
      }
  yield {
    label: 'new press while restoring',
    act: ({ anchor }) => anchor.begin(),
    later: ({ form }) => drag(form, 'pointerdown', [{}]),
  }
}

function playScene(module, { act, later }) {
  let frames = []
  const release = stubGlobals({
    requestAnimationFrame: (action) => frames.push(action),
  })
  return onStage(markup, (stage) => {
    const form = stage.querySelector('form')
    const [outer] = stage.querySelectorAll('div')
    const size = sizeOf(outer)
    const anchor = module.createScrollAnchor(form)
    const journal = []
    const reportError = () => journal.push('error')
    window.addEventListener('error', reportError)
    const frame = () => {
      outer.scrollTop += 7
      const due = frames
      frames = []
      for (const action of due) action()
      journal.push(outer.scrollTop, frames.length)
    }
    try {
      outer.scrollTop = 40
      act({ form, anchor, size })
      outer.scrollTop = 90
      later?.({ form, anchor, size })
      for (let round = 0; round < 2; round++) {
        anchor.restore()
        journal.push(outer.scrollTop)
        frame()
        frame()
        frame()
      }
      return journal
    } finally {
      window.removeEventListener('error', reportError)
      release()
    }
  })
}

export default function* scrollAnchorCases() {
  for (const scene of scenes())
    yield [scene.label, (module) => playScene(module, scene)]
  yield* series(600, play)
}
