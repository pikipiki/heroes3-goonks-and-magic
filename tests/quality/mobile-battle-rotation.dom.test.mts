import { afterEach, expect, it, vi } from 'vitest'
import { userEvent, within } from 'storybook/test'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mts'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mts'

let environment: ReturnType<typeof installMobileEnv>

function rotate(root: Element, battle: object, width: number, height: number) {
  setElementSize(root, width, height)
  sendState(battle, environment)
  environment.runFrame(600)
}

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('restores the dual portrait view after a landscape zoom and keeps that zoom for landscape', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')

  const root = within(document.body).getByRole('region', {
    name: 'Heroes Goonk tactile',
  })
  const battle = buildRichBattleState()

  openBattleSurface(environment, root, 'landscape', battle)

  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

  await user.click(
    within(root).getByRole('button', {
      name: /^(Change battle view|Changer la vue du combat)$/,
    }),
  )

  expect(root.dataset.battleCamera).toBe('close')

  rotate(root, battle, 390, 844)

  expect(root.dataset.battleCamera).toBe('whole')
  expect(root.dataset.battleLayout).toBe('dual')

  rotate(root, battle, 844, 390)

  expect(root.dataset.battleCamera).toBe('close')
  expect(root.dataset.battleLayout).toBe('native')
})
