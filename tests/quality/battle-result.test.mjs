import { afterEach, describe, expect, it, vi } from 'vitest'
import { createBattleResult } from '../../web/battle-result.mjs'

const portraitMocks = vi.hoisted(() => ({
  paintCreaturePortraits: vi.fn(),
  useScreenComponents: vi.fn(),
}))

vi.mock('../../web/ui/material-components.mjs', () => ({
  useScreenComponents: portraitMocks.useScreenComponents,
  renderMarkup(target, markup) {
    target.renderedMarkup = markup
  },
}))

vi.mock('../../web/ui/modal-boundary.mjs', () => ({
  useModalBoundary: () => ({ setOpen: vi.fn() }),
}))

vi.mock('../../web/creature-portraits.mjs', () => ({
  creaturePortrait: (unit) => `<img alt="${unit.name}">`,
  paintCreaturePortraits: portraitMocks.paintCreaturePortraits,
}))

function createNode(tagName) {
  const attributes = new Map()
  const listeners = new Map()
  const children = []
  const drawImage = vi.fn()
  const node = {
    tagName: tagName.toUpperCase(),
    className: '',
    get isConnected() {
      return tagName === 'main' || Boolean(node.parentElement?.isConnected)
    },
    parentElement: null,
    disabled: false,
    textContent: '',
    innerHTML: '',
    dataset: {},
    children,
    drawImage,
    setAttribute: (name, value) => attributes.set(name, value),
    getAttribute: (name) => attributes.get(name),
    toggleAttribute(name, force) {
      if (force) attributes.set(name, '')
      else attributes.delete(name)
    },
    addEventListener: (name, handler) => listeners.set(name, handler),
    dispatchClick(target) {
      listeners.get('click')?.({ target })
    },
    append(...nodes) {
      for (const child of nodes) child.parentElement = node
      children.push(...nodes)
    },
    remove() {
      const owner = node.parentElement
      owner.children.splice(owner.children.indexOf(node), 1)
      node.parentElement = null
    },
    replaceChildren() {
      children.length = 0
    },
    getContext: () => ({ drawImage }),
    querySelectorAll(selector) {
      if (selector !== '[data-result-side]') return []
      const found = []
      const walk = (current) => {
        if (current.dataset?.resultSide !== undefined) found.push(current)
        for (const child of current.children || []) walk(child)
      }
      walk(node)
      return found
    },
  }
  return node
}

afterEach(() => {
  vi.unstubAllGlobals()
  portraitMocks.paintCreaturePortraits.mockClear()
  portraitMocks.useScreenComponents.mockClear()
})

describe('createBattleResult', () => {
  it('renders victory/defeat casualties, paints side portraits after delay, and confirms once', () => {
    let now = 100
    vi.stubGlobal('performance', { now: () => now })
    vi.stubGlobal('document', { createElement: createNode })

    const root = createNode('main')
    const commands = []
    const view = createBattleResult({
      root,
      command: (code) => commands.push(code),
    })

    expect(view.paint({})).toBe(false)
    view.update({ mode: 'map' })
    expect(root.children).toHaveLength(0)

    const victory = {
      mode: 'dialog',
      dialogKind: 'battle-result',
      battleResult: {
        won: true,
        description: 'Glorious {battle}',
        sides: [
          {
            name: 'Hero A',
            winner: true,
            portrait: [10, 20, 58, 64],
            losses: [{ name: 'Pikeman', count: 3 }],
          },
          { name: 'Hero B', winner: false, portrait: null },
        ],
      },
    }
    view.update(victory)
    view.update(victory)
    const [panel] = root.children
    expect(panel.isConnected).toBe(true)
    expect(view.paint({ width: 800, height: 600 })).toBe(true)

    now = 200
    expect(view.paint({ width: 800, height: 600 })).toBe(true)
    expect(
      panel.querySelectorAll('[data-result-side]')[0].drawImage,
    ).toHaveBeenCalledTimes(1)
    expect(portraitMocks.paintCreaturePortraits).toHaveBeenCalledWith(panel)

    const confirmButton = createNode('button')
    confirmButton.closest = (selector) =>
      selector === '[data-result-confirm]' ? confirmButton : null
    panel.dispatchClick({ closest: () => null })
    panel.dispatchClick(confirmButton)
    panel.dispatchClick(confirmButton)
    expect(commands).toEqual([1])
    expect(confirmButton.disabled).toBe(true)

    view.update({
      mode: 'dialog',
      dialogKind: 'battle-result',
      battleResult: { won: false, description: 'Lost' },
    })
    expect(panel.isConnected).toBe(true)
    view.update({ mode: 'map' })
    expect(root.children).toHaveLength(0)
    expect(view.paint({})).toBe(false)
  })
})
