import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { within } from 'storybook/test'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let env
let root

function fireDynamicButton(uiName, attrs = {}) {
  const button = document.createElement('button')
  if (uiName) button.dataset.ui = uiName
  for (const [key, value] of Object.entries(attrs)) {
    button.setAttribute(key, value)
  }
  root.append(button)
  button.click()
  button.remove()
}

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  root = document.querySelector('#mobile-app')
  setElementSize(root, 390, 844)
  setElementSize(root.querySelector('#mobile-scene'), 390, 620, 48, 0)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  env.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('does not send late battle controls after the native game locks the turn', () => {
  const snapshot = buildRichBattleState()
  sendState(snapshot, env)
  sendState(
    {
      ...snapshot,
      turn: false,
      canAct: false,
      canRetreat: false,
      canAutoCombat: false,
      battleUnits: [],
    },
    env,
  )
  const command = env.runtime._vcmiMobileCommand
  const pointer = env.runtime._vcmiMobilePointer
  command.mockClear()
  pointer.mockClear()

  for (const control of [
    'battle-magic',
    'cast-hero-spell',
    'cast-creature-ability',
    'battle-auto',
    'battle-retreat',
    'battle-action',
    'battle-inspect',
  ]) {
    fireDynamicButton(control)
  }
  fireDynamicButton('', { 'data-inspect-stack': '1' })

  expect(root.dataset.sheet).toBeUndefined()
  expect(command).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()
})

it('explains why an English hero cannot cast when a previous magic action is delivered', () => {
  localeSession.language = 'en'
  sendState(buildRichBattleState({ heroHasSpellbook: false }), env)
  const command = env.runtime._vcmiMobileCommand
  command.mockClear()
  fireDynamicButton('battle-magic')
  expect(root.querySelector('.toast-mobile').textContent).toBe(
    'Your hero cannot cast a spell right now.',
  )
  expect(command).not.toHaveBeenCalled()
})

it('closes inspection before cancelling an active spell for a deferred wait action', () => {
  sendState({ mode: 'map', turn: true }, env)
  const targeting = buildRichBattleState({ spellTargeting: true })
  sendState(targeting, env)
  root.querySelector('[data-ui="battle-inspect"]').click()
  expect(root.dataset.sheet).toBe('battle-inspection')
  const command = env.runtime._vcmiMobileCommand
  command.mockClear()

  fireDynamicButton('wait')
  expect(root.dataset.sheet).toBeUndefined()
  expect(command).toHaveBeenCalledExactlyOnceWith(14, 2, 0, 0, 0, 0)
  sendState({ ...targeting, spellTargeting: false }, env)
  expect(command.mock.calls).toEqual([
    [14, 2, 0, 0, 0, 0],
    [12, 1, 2, 0, 0, 0],
  ])
})

it('ignores a strategic focus gesture while troop inspection is open', () => {
  const snapshot = buildRichBattleState()
  const strategy = openBattleSurface(env, root, 'portrait', snapshot)
  root.querySelector('[data-ui="battle-inspect"]').click()
  expect(root.dataset.sheet).toBe('battle-inspection')
  const pointer = env.runtime._vcmiMobilePointer
  const command = env.runtime._vcmiMobileCommand

  strategy.dispatchEvent(
    new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' }),
  )
  expect(pointer).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()
  expect(root.dataset.sheet).toBe('battle-inspection')
  root.querySelector('[data-ui="close-sheet"]').click()
})

it('does not paint an expired troop preview', () => {
  const snapshot = buildRichBattleState()
  openBattleSurface(env, root, 'landscape', snapshot)
  const expired = document.createElement('canvas')
  expired.dataset.unitPreview = '619,260'
  root.append(expired)
  const context = expired.getContext('2d')
  env.runFrame(540)
  expect(context.clearRect).toHaveBeenCalledWith(0, 0, 90, 90)
  expect(context.drawImage).not.toHaveBeenCalled()
  expired.remove()
})

it('cancels a targeted spell from the folded magic action', () => {
  localeSession.language = 'en'
  const battle = buildRichBattleState()
  const { _vcmiMobileCommand: command } = env.runtime
  sendState({ ...battle, spellTargeting: true, selectedSpell: 'Shield' }, env)
  command.mockClear()
  const dock = within(root).getByRole('navigation')
  within(dock).getByRole('button', { name: 'More actions' }).click()
  const magic = within(document.body).getByRole('menuitem', {
    name: 'Magic',
    hidden: true,
  })
  expect(magic.disabled).toBe(false)
  magic.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(14, 2, 0, 0, 0, 0)

  sendState(battle, env)
})
