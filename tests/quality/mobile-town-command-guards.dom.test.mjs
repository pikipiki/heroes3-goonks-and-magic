import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { disposeMaterialRoot } from '../../web/ui/mui-runtime.mjs'
import { restoreMovedActions } from '../../web/ui/render.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let env
let root

function fireDynamicButton(uiName) {
  const button = document.createElement('button')
  button.dataset.ui = uiName
  root.append(button)
  button.click()
  button.remove()
}

function flushTownTransition() {
  vi.advanceTimersByTime(450)
  env.runFrame(500)
  env.runFrame(520)
}

beforeAll(async () => {
  vi.useFakeTimers()
  const removeChild = Node.prototype.removeChild
  vi.spyOn(Node.prototype, 'removeChild').mockImplementation(function (child) {
    if (child.parentNode !== this) {
      console.error('Observed DOM ownership mismatch', {
        parent: this.nodeName,
        parentId: this.id,
        parentClass: this.className,
        child: child.nodeName,
        childId: child.id,
        childClass: child.className,
        actualParent: child.parentNode?.nodeName,
        actualParentClass: child.parentNode?.className,
        stack: new Error().stack,
      })
    }
    return removeChild.call(this, child)
  })

  env = installMobileEnv({ language: 'fr' })
  await import('../../web/mobile.mjs')
  root = document.querySelector('#mobile-app')
  setElementSize(root, 390, 844)
  setElementSize(root.querySelector('.mobile-top'), 390, 48)
  setElementSize(root.querySelector('.mobile-nav'), 390, 56, 788, 0)
  setElementSize(root.querySelector('#mobile-scene'), 390, 620, 48, 0)
  setElementSize(root.querySelector('#mobile-overview'), 240, 240, 48, 0)
  vi.advanceTimersByTime(500)
})

afterAll(async () => {
  sendState({ mode: 'menu', turn: false }, env)
  await Promise.resolve()
  installScreenComponents().dispose()
  restoreMovedActions(root)

  const hosts = [document.body]
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_ELEMENT,
  )
  while (walker.nextNode()) hosts.push(walker.currentNode)
  for (const host of hosts.reverse()) disposeMaterialRoot(host)

  document.body.replaceChildren()
  await Promise.resolve()
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  env.restore()
})

it('returns from a building detail to the list before closing the construction sheet', async () => {
  sendState({ mode: 'map', turn: true }, env)
  sendState(
    {
      mode: 'town',
      turn: true,
      townName: 'Steadwick',
      townFaction: 'core:castle',
      armyTownId: 25,
      buildings: [
        {
          id: 5,
          key: 'core:tavern',
          name: 'Taverne',
          state: 3,
          allowed: true,
          built: false,
        },
      ],
    },
    env,
  )
  flushTownTransition()
  root.querySelector('[data-ui="build"]').click()
  await vi.advanceTimersByTimeAsync(1700)
  expect(root.dataset.sheet).toBe('build')
  root.querySelector('[data-building-id="5"]').click()
  expect(root.querySelector('.building-detail')).not.toBeNull()

  const back = root.querySelector('[data-ui="sheet-back"]')
  back.click()
  expect(root.dataset.sheet).toBe('build')
  expect(root.querySelector('.building-detail')).toBeNull()
  expect(root.querySelector('[data-building-id="5"]')).not.toBeNull()
  back.click()
  expect(root.dataset.sheet).toBeUndefined()
})

it('rejects a queued adventure action when the hero and castle disappear', () => {
  const snapshot = {
    mode: 'map',
    turn: true,
    heroName: 'Catherine',
    heroes: [{ index: 0, name: 'Catherine' }],
    towns: [{ index: 0, name: 'Steadwick' }],
    exchangePartners: [{ id: 9, name: 'Orrin' }],
  }
  sendState(snapshot, env)
  sendState(
    {
      ...snapshot,
      heroName: '',
      heroes: [],
      towns: [],
      exchangePartners: [],
    },
    env,
  )
  const command = env.runtime._vcmiMobileCommand
  command.mockClear()

  fireDynamicButton('hero-exchange')
  fireDynamicButton('center-town')
  fireDynamicButton('heroes')
  expect(command).not.toHaveBeenCalled()
  expect(root.dataset.sheet).toBeUndefined()
  expect(root.querySelector('.toast-mobile').textContent).toBe(
    'Select a hero on the map first.',
  )
})

it('checks current availability before handling queued town and recruitment actions', () => {
  const town = {
    mode: 'town',
    turn: true,
    townName: 'Steadwick',
    townFaction: 'core:castle',
    buildings: [{ id: 4, key: 'core:blacksmith', built: true }],
  }
  const offer = {
    mode: 'recruit',
    turn: true,
    recruitAmount: 3,
    recruitMaximum: 10,
    recruitUnit: { id: 1, name: 'Piquier' },
  }
  const deliverControl = (previous) => {
    const button = previous.cloneNode(false)
    button.disabled = false
    root.append(button)
    button.click()
    button.remove()
  }
  const command = env.runtime._vcmiMobileCommand
  sendState(town, env)
  vi.advanceTimersByTime(450)
  env.runFrame(500)
  const forge = root.querySelector('[data-ui="town-blacksmith"]')
  expect(forge.disabled).toBe(false)
  sendState({ ...town, buildings: [] }, env)
  vi.advanceTimersByTime(450)
  env.runFrame(550)
  command.mockClear()
  deliverControl(forge)
  expect(command).not.toHaveBeenCalled()

  sendState(offer, env)
  const recruit = root.querySelector('[data-ui="confirm-recruit"]')
  const maximum = root.querySelector('[data-ui="max-recruit"]')
  expect(recruit.disabled).toBe(false)
  expect(maximum.disabled).toBe(false)
  sendState({ ...offer, turn: false, recruitMaximum: undefined }, env)
  deliverControl(recruit)
  expect(command).not.toHaveBeenCalled()
  deliverControl(maximum)
  expect(command).toHaveBeenCalledExactlyOnceWith(31, 0, 0, 0, 0, 0)
})

it('does not focus the original adventure command after its owner removes it', () => {
  const snapshot = {
    mode: 'map',
    turn: true,
    heroName: 'Catherine',
    hasPath: true,
  }
  sendState(snapshot, env)
  const move = root.querySelector('[data-ui="move"]')
  move.focus()
  expect(document.activeElement).toBe(move)
  root.dispatchEvent(new Event('goonk-open-army'))
  expect(root.dataset.sheet).toBe('army')
  move.remove()
  expect(move.isConnected).toBe(false)
  const restore = vi.spyOn(move, 'focus')

  root.querySelector('[data-ui="close-sheet"]').click()
  expect(root.dataset.sheet).toBeUndefined()
  expect(restore).not.toHaveBeenCalled()
})

it('offers commander recruitment in both languages when the visiting hero is eligible', () => {
  const town = {
    mode: 'town',
    turn: true,
    townName: 'Steadwick',
    townFaction: 'core:castle',
    buildings: [{ id: 5, key: 'core:tavern', built: true }],
  }
  const action = () => root.querySelector('[data-ui="hire-commander"]')
  const command = env.runtime._vcmiMobileCommand
  const previous = localeSession.language

  try {
    for (const [language, label] of [
      ['en', 'Hire a commander'],
      ['fr', 'Engager un commandant'],
    ]) {
      localeSession.language = language
      sendState(town, env)
      flushTownTransition()
      expect(action()).toBeNull()

      sendState({ ...town, townCommanderRecruitment: true }, env)
      flushTownTransition()
      expect(action().textContent).toBe(label)
      command.mockClear()
      action().click()
      expect(command).toHaveBeenCalledExactlyOnceWith(123, 0, 0, 0, 0, 0)
    }
  } finally {
    localeSession.language = previous
  }
})
