import { required } from '../../src/browser/required-value.mts'
import { mountPreparedFixture } from './native-material-fixtures.mts'
import { userEvent, within } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import { restoreMovedActions } from '../../web/ui/render.mjs'
import {
  closeActionDockMenu,
  restoreActionDock,
  useActionDock,
} from '../../web/ui/action-dock.mjs'
import { useBattleControls } from '../../web/ui/battle-controls.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const inside: (
  area: HTMLElement,
  name: string | RegExp,
) => HTMLElement | null = (area, name) =>
  within(area).queryByRole('button', { name })

const moreIn: (area: HTMLElement) => HTMLElement | null = (area) =>
  inside(area, /More actions|Autres actions/u)

it('restores moved MUI action nodes and removes orphan docks during mountPreparedFixture', () => {
  const root = document.createElement('section')
  const external = document.createElement('div')

  document.body.append(root, external)

  mountPreparedFixture(
    root,
    '<header><button data-ui-header-close="true">X</button></header><div class="slot"><button class="a">A</button><button class="b">B</button></div><footer></footer>',
  )

  const firstBtn = inside(root, 'A')
  const secondBtn = inside(root, 'B')
  const wrapper = document.createElement('div')

  root.append(wrapper)
  wrapper.append(required(firstBtn, 'A'))

  mountPreparedFixture(
    root,
    '<div class="slot"><button class="a">A</button><button class="b">B</button></div>',
    { stable: true },
  )
  wrapper.append(required(inside(root, 'A'), 'A'))
  required(inside(root, 'B'), 'B').remove()

  const orphanClose = document.createElement('span')

  orphanClose.setAttribute('data-ui-header-close', 'true')

  const orphanDock = document.createElement('div')

  orphanDock.className = 'ui-action-dock'

  const nonEmptyDock = document.createElement('div')

  nonEmptyDock.className = 'ui-action-dock'
  nonEmptyDock.innerHTML = '<span>keep</span>'
  root.append(orphanClose, orphanDock, nonEmptyDock)

  mountPreparedFixture(
    root,
    '<div class="slot"><button class="a">A</button><button class="b">B</button></div>',
    { stable: true },
  )

  expect(orphanClose.isConnected).toBe(false)
  expect(orphanDock.isConnected).toBe(false)
  expect(inside(root, 'X')).toBeNull()

  const otherRoot = document.createElement('section')

  document.body.append(otherRoot)
  mountPreparedFixture(
    otherRoot,
    '<div class="wrap"><button class="x">X</button><button class="y">Y</button></div>',
  )

  const movedX = inside(otherRoot, 'X')
  const movedY = inside(otherRoot, 'Y')
  const inner = document.createElement('div')

  inner.append(required(movedX, 'X'))
  external.append(inner)
  restoreMovedActions(external)
  inner.append(required(movedY, 'Y'))
  restoreMovedActions(external)

  expect(otherRoot.contains(movedX)).toBe(true)
  expect(otherRoot.contains(movedY)).toBe(true)
  expect(secondBtn).toBeTruthy()
})

it('manages action dock overflow menus, groups, replacement and restoration', async () => {
  useActionDock(null)

  const unusedDock = document.createElement('div')

  closeActionDockMenu(unusedDock)
  restoreActionDock(unusedDock)

  const dock = document.createElement('footer')
  const group = document.createElement('div')

  group.className = 'ui-action-group'

  const makeBtn: (label: string, cls?: string) => HTMLButtonElement = (
    label,
    cls = '',
  ) => {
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

  const overflowTrigger: () => HTMLElement | null = () => moreIn(dock)

  const moreBtn = required(overflowTrigger(), 'More')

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
  required(replacement, 'replacement').remove()
  restoreActionDock(dock)

  expect(midTwo.parentElement).toBe(dock)
  expect(midTwo.getAttribute('role')).toBe('switch')

  useActionDock(dock, { limit: 2 })
  required(overflowTrigger(), 'More').remove()
  useActionDock(dock, {
    limit: 1,
    keepButtons: (list) => [required(list[0], 'action')],
  })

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
