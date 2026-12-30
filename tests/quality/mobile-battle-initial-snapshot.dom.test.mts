import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import {
  battleOneClick,
  setBattleOneClick,
} from '../../web/battle-preferences.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  battlePlayer,
  captureTouches,
  mobileScene,
  mobileShell,
  tapAt,
} from './battle-player-fixtures.mts'
import { signalWindow } from './browser-signal-fixtures.mts'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mts'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mts'

interface SceneCanvasMock extends HTMLCanvasElement {
  setPointerCapture: ((pointerId: number) => void) & {
    mockClear?: () => void
  }
}

let environment: ReturnType<typeof installMobileEnv>
let app: ReturnType<typeof mobileShell>
let scene: SceneCanvasMock

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  app = mobileShell()
  scene = mobileScene()
  captureTouches(scene)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('waits for the round before previewing movement without the roster', async () => {
  const previousPreference = battleOneClick()

  setBattleOneClick(false)

  try {
    vi.advanceTimersByTime(600)

    const cell = {
      x: 234,
      y: 280,
      hex: 23,
      reachable: true,
      actionLabel: 'Move',
    }
    const battle = buildRichBattleState({
      round: undefined,
      battleUnits: undefined,
      battleCells: [cell],
    })
    const surface = openBattleSurface(environment, app, 'landscape', battle)
    const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
      environment.runtime

    expect(screen.getByText(/Tour 1(?!\d)/u)).toBeTruthy()

    tapBattleCell(environment, surface, cell)

    expect(pointer).not.toHaveBeenCalled()
    expect(command).not.toHaveBeenCalled()

    sendState({ ...battle, round: 7 }, environment)

    expect(screen.getByText(/Tour 7(?!\d)/u)).toBeTruthy()

    tapBattleCell(environment, surface, cell)

    expect(pointer).toHaveBeenCalledExactlyOnceWith(cell.x, cell.y, 0)

    const player = battlePlayer()

    await player.user.click(player.action())

    expect(command).toHaveBeenCalledExactlyOnceWith(14, 4, cell.hex, 0, 0, 0)
  } finally {
    setBattleOneClick(previousPreference)
  }
})

it('leaves the portrait follow camera passive during the native animation', async () => {
  const battle = buildRichBattleState({ battleCamera: { active: true } })

  openBattleSurface(environment, app, 'portrait', battle)

  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime

  if (scene.setPointerCapture.mockClear === undefined) {
    throw new Error('Missing pointer capture mock')
  }

  scene.setPointerCapture.mockClear()
  await tapAt(scene, 120, 210)

  expect(scene.setPointerCapture).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()

  sendState({ ...battle, battleCamera: { active: false } }, environment)
  await tapAt(scene, 120, 210)

  expect(scene.setPointerCapture).toHaveBeenCalledOnce()
  expect(pointer).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()
})

it('preserves the battle panel scroll when the header changes without a viewport resize', async () => {
  const battle = buildRichBattleState()

  openBattleSurface(environment, app, 'landscape', battle)

  const panel = within(app)
    .getByText(/Tour \d+/u)
    .closest('section')
  const header = within(app).getByRole('banner')

  setElementSize(header, 844, 48)
  signalWindow('resize')
  environment.runFrame(550)

  if (panel === null) {
    throw new Error('Missing battle panel')
  }

  panel.scrollTop = 73
  setElementSize(header, 844, 64)
  signalWindow('resize')
  environment.runFrame(570)

  expect(app.style.getPropertyValue('--mobile-top-height')).toBe('64px')
  expect(panel.scrollTop).toBe(73)

  setElementSize(app, 800, 390)
  signalWindow('resize')
  environment.runFrame(590)

  expect(panel.scrollTop).toBe(0)
  expect(environment.runtime._vcmiMobileCommand).not.toHaveBeenCalled()
})

it('leaves the padding outside the battle canvas inert in landscape', async () => {
  const battle = buildRichBattleState()
  const surface = openBattleSurface(environment, app, 'landscape', battle)
  const pointer = environment.runtime._vcmiMobilePointer
  const command = environment.runtime._vcmiMobileCommand
  const bounds = surface.getBoundingClientRect()

  await tapAt(surface, bounds.left + 1, bounds.top + bounds.height / 2)

  expect(pointer).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()
})
