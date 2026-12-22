import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let env

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  env.restore()
  document.body.replaceChildren()
})

it('routes commander choices and closing to the native engine across view changes', () => {
  const command = env.runtime._vcmiMobileCommand
  const pointer = env.runtime._vcmiMobilePointer
  const state = {
    mode: 'dialog',
    dialogKind: 'commander',
    windowToken: 10,
    dialogPresentation: {
      title: 'Commander',
      choices: [
        { label: 'Attack', description: 'More attack', inspectable: true },
        {
          label: 'Speed',
          selectable: true,
          rect: { x: 10, y: 20, w: 31, h: 11 },
        },
      ],
    },
  }
  sendState(state, env)
  const root = document.querySelector('#mobile-app')
  const panel = root.querySelector('.dialog-presentation')
  expect(panel.isConnected).toBe(true)
  command.mockClear()
  pointer.mockClear()

  const choices = panel.querySelector('[data-commander-choice]')
  choices.value = '1'
  choices.dispatchEvent(new Event('change', { bubbles: true }))
  expect(pointer).toHaveBeenCalledExactlyOnceWith(26, 26, 1)
  expect(command).not.toHaveBeenCalled()

  panel.querySelector('[data-dialog-classic]').click()
  expect(panel.isConnected).toBe(false)
  root.querySelector('[data-ui="commander-mobile"]').click()
  expect(panel.isConnected).toBe(true)
  panel.querySelector('[data-dialog-confirm]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(43, 0, 0, 0, 0, 0)
})

it('closes the classic commander with the mobile back command only once', () => {
  const command = env.runtime._vcmiMobileCommand
  sendState({ mode: 'map', turn: true }, env)
  sendState(
    {
      mode: 'dialog',
      dialogKind: 'commander',
      dialogPresentation: { title: 'Commander', choices: [] },
    },
    env,
  )
  const root = document.querySelector('#mobile-app')
  root.querySelector('[data-dialog-classic]').click()
  const classicBack = root.querySelector('[data-ui="presentation-back"]')
  expect(classicBack.disabled).toBe(false)
  command.mockClear()
  classicBack.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(43, 0, 0, 0, 0, 0)

  sendState({ mode: 'hero', turn: true, heroWindow: { id: 8 } }, env)
  expect(root.querySelector('[data-ui="presentation-back"]')).toBeNull()
})
