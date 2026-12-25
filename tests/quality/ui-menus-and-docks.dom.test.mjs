import { userEvent, within } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import { renderMarkup, restoreMovedActions } from '../../web/ui/render.mjs'
import {
  closeActionDockMenu,
  restoreActionDock,
  useActionDock,
} from '../../web/ui/action-dock.mjs'
import { useBattleControls } from '../../web/ui/battle-controls.mjs'
import { prepareNativeRender } from '../../generated/web/ui/render-lifecycle.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const inside = (area, name) => within(area).queryByRole('button', { name })

const moreIn = (area) => inside(area, /More actions|Autres actions/u)

it('marks a dock whose owner uses the SVG namespace', () => {
  const dock = document.createElementNS('http://www.w3.org/2000/svg', 'g')

  useActionDock(dock, { surface: 'map' })
  useActionDock(dock, { surface: '' })

  expect(dock.classList.contains('ui-action-dock')).toBe(true)
  expect(dock.getAttribute('data-ui-actions')).toBe('')
  expect(dock.getAttribute('data-ui-surface')).toBe('map')

  restoreActionDock(dock)
})

it('restores moved MUI action nodes and removes orphan docks during renderMarkup', () => {
  const root = document.createElement('section')
  const external = document.createElement('div')

  document.body.append(root, external)

  renderMarkup(
    root,
    '<header><button data-ui-header-close="true">X</button></header><div class="slot"><button class="a">A</button><button class="b">B</button></div><footer></footer>',
  )

  const firstBtn = inside(root, 'A')
  const secondBtn = inside(root, 'B')
  const wrapper = document.createElement('div')

  root.append(wrapper)
  wrapper.append(firstBtn)

  renderMarkup(
    root,
    '<div class="slot"><button class="a">A</button><button class="b">B</button></div>',
    { stable: true },
  )
  wrapper.append(inside(root, 'A'))
  inside(root, 'B').remove()

  const orphanClose = document.createElement('span')

  orphanClose.setAttribute('data-ui-header-close', 'true')

  const orphanDock = document.createElement('div')

  orphanDock.className = 'ui-action-dock'

  const nonEmptyDock = document.createElement('div')

  nonEmptyDock.className = 'ui-action-dock'
  nonEmptyDock.innerHTML = '<span>keep</span>'
  root.append(orphanClose, orphanDock, nonEmptyDock)

  renderMarkup(
    root,
    '<div class="slot"><button class="a">A</button><button class="b">B</button></div>',
    { stable: true },
  )

  expect(orphanClose.isConnected).toBe(false)
  expect(orphanDock.isConnected).toBe(false)
  expect(inside(root, 'X')).toBeNull()

  const otherRoot = document.createElement('section')

  document.body.append(otherRoot)
  renderMarkup(
    otherRoot,
    '<div class="wrap"><button class="x">X</button><button class="y">Y</button></div>',
  )

  const movedX = inside(otherRoot, 'X')
  const movedY = inside(otherRoot, 'Y')
  const inner = document.createElement('div')

  inner.append(movedX)
  external.append(inner)
  restoreMovedActions(external)
  inner.append(movedY)
  restoreMovedActions(external)

  expect(otherRoot.contains(movedX)).toBe(true)
  expect(otherRoot.contains(movedY)).toBe(true)
  expect(secondBtn).toBeTruthy()
})

it('preserves an action whose recorded parent is detached', () => {
  const root = document.createElement('section')

  document.body.append(root)
  renderMarkup(root, '<div class="slot"><button>Play</button></div>')

  const button = inside(root, 'Play')
  const formerParent = button.parentElement

  root.append(button)
  formerParent.remove()
  prepareNativeRender(root)

  expect(inside(root, 'Play')).toBe(button)
  expect(formerParent.isConnected).toBe(false)
})

it('manages action dock overflow menus, groups, replacement and restoration', async () => {
  useActionDock(null)

  const unusedDock = document.createElement('div')

  closeActionDockMenu(unusedDock)
  restoreActionDock(unusedDock)

  const dock = document.createElement('footer')
  const group = document.createElement('div')

  group.className = 'ui-action-group'

  const makeBtn = (label, cls = '') => {
    const btn = document.createElement('button')

    btn.textContent = label

    if (cls) btn.className = cls

    return btn
  }

  const primary = makeBtn('Confirm', 'primary')
  const midOne = makeBtn('One')
  const midTwo = makeBtn('Two')
  const hiddenBtn = makeBtn('Hidden')

  hiddenBtn.hidden = true

  const exit = makeBtn('Back')

  dock.append(group, primary, midOne, midTwo, hiddenBtn, exit)
  document.body.append(dock)

  useActionDock(dock, { limit: 2, surface: 'panel' })

  const overflowTrigger = () => moreIn(dock)

  const moreBtn = overflowTrigger()

  expect(moreBtn.hidden).toBe(false)
  expect(midOne.getAttribute('role')).toBe('menuitem')

  useActionDock(dock, { limit: 2, moreLabel: 'Extra' })

  expect(moreBtn.textContent).toBe('Extra')

  useActionDock(dock, { limit: 2, keepButtons: () => [primary, midOne] })

  expect(midOne.parentElement).toBe(dock)
  expect(midOne.getAttribute('role')).toBeNull()

  await userEvent.click(moreBtn)

  expect(moreBtn.getAttribute('aria-expanded')).toBe('true')

  useActionDock(dock, { overflow: false })

  expect(moreBtn.isConnected).toBe(false)
  expect(midTwo.parentElement).toBe(dock)
  expect(midTwo.getAttribute('role')).toBeNull()

  useActionDock(dock, { limit: 2 })

  const replacement = overflowTrigger()

  expect(replacement).not.toBe(moreBtn)

  midTwo.setAttribute('role', 'switch')
  replacement.remove()
  restoreActionDock(dock)

  expect(midTwo.parentElement).toBe(dock)
  expect(midTwo.getAttribute('role')).toBe('switch')

  useActionDock(dock, { limit: 2 })
  overflowTrigger().remove()
  useActionDock(dock, { limit: 1, keepButtons: (list) => [list[0]] })

  expect(overflowTrigger()).toBeTruthy()

  restoreActionDock(dock)

  expect(overflowTrigger()).toBeNull()

  const plainDock = document.createElement('footer')
  const btnOne = makeBtn('One')
  const btnTwo = makeBtn('Two')
  const btnThree = makeBtn('Three')

  plainDock.append(btnOne, btnTwo, btnThree)
  document.body.append(plainDock)
  useActionDock(plainDock, { limit: 4 })
  closeActionDockMenu(plainDock)
  btnThree.remove()
  useActionDock(plainDock, { limit: 1 })

  expect(moreIn(plainDock)).toBeTruthy()
})

it('applies battle controls action docks only in battle mode and without target picker', () => {
  const root = document.createElement('div')

  root.dataset.mode = 'map'
  useBattleControls(root)

  root.dataset.mode = 'battle'

  const nav = document.createElement('div')

  nav.className = 'mobile-nav'

  const team = document.createElement('div')

  team.className = 'battle-team-actions'

  for (const kind of [
    'battle-action',
    'defend',
    'target',
    'extra-1',
    'extra-2',
  ]) {
    const btn = document.createElement('button')

    btn.dataset.ui = kind
    btn.textContent = kind
    nav.append(btn)
  }

  for (const kind of ['battle-auto', 'retreat', 'surrender']) {
    const btn = document.createElement('button')

    btn.dataset.ui = kind
    btn.textContent = kind
    team.append(btn)
  }

  root.append(nav, team)
  document.body.append(root)
  useBattleControls(root)

  expect(moreIn(nav)).toBeTruthy()
  expect(moreIn(team)).toBeTruthy()

  const picker = document.createElement('div')

  picker.className = 'target-picker-head'
  nav.append(picker)
  team.remove()
  useBattleControls(root)
})
