import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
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
