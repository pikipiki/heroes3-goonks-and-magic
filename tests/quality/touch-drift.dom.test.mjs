import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, userEvent } from 'storybook/test'
import { protectBattleControls } from '../../web/battle-controls.mjs'
import { protectMenuButtons } from '../../web/menu-press.mjs'
import { bindPress, protectTouchClicks } from '../../web/mobile-press.mjs'

const place = { left: 10, top: 10, width: 100, height: 48 }
const finger = { clientX: 60, clientY: 34 }
const covers = ({ left, top, width, height }, horizontal, vertical) =>
  horizontal >= left &&
  horizontal <= left + width &&
  vertical >= top &&
  vertical <= top + height
const initialWidth = window.innerWidth
let places

const surfaces = () => [
  ...screen.queryAllByRole('button'),
  ...screen.queryAllByRole('status'),
]

beforeEach(() => {
  places = new Map()
  document.elementFromPoint = (horizontal, vertical) =>
    surfaces().findLast(
      (surface) =>
        places.has(surface) &&
        covers(places.get(surface), horizontal, vertical),
    ) ?? null
})

afterEach(() => {
  document.body.replaceChildren()
  delete document.elementFromPoint
  window.innerWidth = initialWidth
})

function put(surface, rect) {
  places.set(surface, rect)
  surface.getBoundingClientRect = () => ({
    ...places.get(surface),
    right: places.get(surface).left + places.get(surface).width,
    bottom: places.get(surface).top + places.get(surface).height,
  })
  return surface
}

const ways = {
  bindPress: ({ button, activate }) => bindPress(button, activate),
  protectTouchClicks: ({ root, button, activate }) => {
    button.addEventListener('click', activate)
    protectTouchClicks(root)
  },
  protectMenuButtons: ({ root, activate }) =>
    protectMenuButtons(root, activate),
  protectBattleControls: ({ root, button, activate }) => {
    root.className = 'mobile-nav'
    root.dataset.mode = 'battle'
    button.addEventListener('click', activate)
    protectBattleControls(root)
  },
}

function addButton(root, label) {
  const added = document.createElement('button')
  added.textContent = label
  root.append(added)
  return put(added, place)
}

function mount(protect) {
  const root = document.createElement('main')
  document.body.append(root)
  const button = addButton(root, 'Towns')
  const activate = vi.fn()
  protect({ root, button, activate })
  const pressWhile = async (change, coords = finger) => {
    const user = userEvent.setup()
    await user.pointer({ keys: '[TouchA>]', target: button, coords })
    change()
    const target = button.isConnected
      ? button
      : document.elementFromPoint(coords.clientX, coords.clientY)
    await user.pointer({ keys: '[/TouchA]', target, coords })
  }
  const moveTo = (change) => places.set(button, { ...place, ...change })
  return { root, button, activate, pressWhile, moveTo }
}

describe.each(Object.entries(ways))('%s, same button', (name, protect) => {
  it.each([
    ['1 px down', { top: 11 }],
    ['3 px aside', { left: 13 }],
    ['6 px up and aside', { left: 4, top: 4 }],
    ['wider by 6 px', { width: 106 }],
    ['lower by 4 px', { height: 44 }],
  ])('keeps a press that ends %s', async (label, change) => {
    const { activate, pressWhile, moveTo } = mount(protect)
    await pressWhile(() => moveTo(change))
    expect(activate).toHaveBeenCalledOnce()
  })

  it.each([
    ['7 px down', { top: 17 }],
    ['7 px aside', { left: 3 }],
    ['narrower by 7 px', { width: 93 }],
    ['shifted and resized by 8 px', { left: 14, width: 104 }],
  ])('refuses a press that ends %s', async (label, change) => {
    const { activate, pressWhile, moveTo } = mount(protect)
    await pressWhile(() => moveTo(change))
    expect(activate).not.toHaveBeenCalled()
  })

  it.each([
    ['left', { clientX: 11 }, { left: 14 }],
    ['right', { clientX: 109 }, { left: 6 }],
    ['top', { clientY: 11 }, { top: 14 }],
    ['bottom', { clientY: 57 }, { top: 6 }],
  ])(
    'refuses a release past the current %s edge',
    async (label, position, change) => {
      const { activate, pressWhile, moveTo } = mount(protect)
      await pressWhile(() => moveTo(change), { ...finger, ...position })
      expect(activate).not.toHaveBeenCalled()
    },
  )
})

const obstacles = {
  'another button in the same place': ({ root, button }) => {
    button.remove()
    addButton(root, 'Demolish')
  },
  'another button that slides under the finger': ({ root }) => {
    addButton(root, 'Demolish')
  },
  'a panel that covers it': () => {
    const panel = document.createElement('div')
    panel.setAttribute('role', 'status')
    document.body.append(put(panel, { ...place, width: 300, height: 300 }))
  },
  'its own deactivation': ({ button }) => {
    button.disabled = true
  },
  'a rotation': () => {
    window.innerWidth = initialWidth + 200
  },
}

describe.each(Object.entries(ways))('%s, other target', (name, protect) => {
  it.each(Object.entries(obstacles))(
    'refuses a press interrupted by %s',
    async (label, interrupt) => {
      const mounted = mount(protect)
      await mounted.pressWhile(() => interrupt(mounted))
      expect(mounted.activate).not.toHaveBeenCalled()
    },
  )
})

it.each(['protectTouchClicks', 'protectMenuButtons', 'protectBattleControls'])(
  '%s never hands the press to the button that takes the place',
  async (name) => {
    const { root, button, activate, pressWhile } = mount(ways[name])
    const replaced = vi.fn()
    await pressWhile(() => {
      button.remove()
      addButton(root, 'Demolish').addEventListener('click', replaced)
    })
    expect(activate).not.toHaveBeenCalled()
    expect(replaced).not.toHaveBeenCalled()
  },
)
