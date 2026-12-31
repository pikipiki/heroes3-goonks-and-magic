import { required } from '../../src/browser/required-value.mts'
import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
  setOverviewSize,
} from './mobile-fixtures.mts'
import {
  gameNavigation,
  gameScene,
  gameShell,
  playerControls,
  topBar,
} from './mobile-user-fixtures.mts'
import { sampleTownState } from './town-building-menu-fixtures.mts'

import type { SceneDrawing } from './mobile-fixtures.types.mts'

let env: ReturnType<typeof installMobileEnv>
let root: HTMLElement
let scene: HTMLCanvasElement
let player: ReturnType<typeof playerControls>

const quantityField = () =>
  screen.getByLabelText<HTMLInputElement>('Quantité à recruter')

const summary = () => screen.getByText(/^Chargement du recrutement/u)

const cancelButtons = () =>
  within(root).queryAllByRole('button', { name: /^(?:Retour|Back)$/u })

const enterQuantity = async (value: string): Promise<void> => {
  await player.user.clear(quantityField())
  await player.user.type(quantityField(), value)
}

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv({ language: 'fr' })
  await import('../../web/mobile.mjs')
  root = gameShell()
  scene = gameScene(root)
  player = playerControls(root)
  setElementSize(root, 844, 390)
  setElementSize(topBar(root), 844, 48)
  setElementSize(gameNavigation(root), 844, 56, 334, 0)
  setElementSize(scene, 600, 320, 48, 0)
  setOverviewSize(240, 112, 48, 0)
  vi.advanceTimersByTime(500)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  env.restore()
  document.body.innerHTML = ''
})

it('draws the native dialog in its published bounds when there is no mobile presentation', () => {
  const context: SceneDrawing = required(
    scene.getContext('2d'),
    'scene context',
  )

  if (
    context.drawImage.mockClear === undefined ||
    context.drawImage.mock === undefined
  ) {
    throw new Error('Missing drawImage mock')
  }

  context.drawImage.mockClear()
  sendState({ mode: 'dialog', rect: { x: 110, y: 145, w: 360, h: 240 } }, env)
  vi.advanceTimersByTime(500)
  env.runFrame(550)

  expect(context.drawImage.mock.lastCall?.slice(0, 5)).toEqual([
    env.canvas,
    110,
    145,
    360,
    240,
  ])
})

it('zooms a native dialog in place and preserves its original canvas bounds', async () => {
  const context: SceneDrawing = required(
    scene.getContext('2d'),
    'scene context',
  )
  const command = env.runtime._vcmiMobileCommand

  const canvasFrame = () =>
    required(
      required(context.drawImage.mock, 'drawing history').calls.findLast(
        ([source]) => source === env.canvas,
      ),
      'canvas frame',
    )

  sendState({ mode: 'map', turn: false }, env)
  sendState({ mode: 'dialog', rect: { x: 110, y: 145, w: 360, h: 240 } }, env)
  vi.advanceTimersByTime(450)
  env.runFrame(560)

  const original = canvasFrame()

  if (typeof original[3] !== 'number' || typeof original[4] !== 'number') {
    throw new Error('Missing canvas dimensions')
  }

  command.mockClear()

  expect(original.slice(1, 5)).toEqual([110, 145, 360, 240])

  const zoomIn = screen.getByText('＋ Zoom')

  for (let press = 0; press < 4; press += 1) await player.user.click(zoomIn)

  env.runFrame(580)

  expect(canvasFrame()[3]).toBeLessThan(original[3])
  expect(canvasFrame()[4]).toBeLessThan(original[4])

  const zoomOut = screen.getByText('− Zoom')

  for (let press = 0; press < 4; press += 1) await player.user.click(zoomOut)

  env.runFrame(600)

  expect(canvasFrame()).toEqual(original)
  expect(command).not.toHaveBeenCalled()
})

it('ignores recruitment quantities outside the available stock', async () => {
  const recruiting = {
    mode: 'recruit',
    turn: true,
    recruitAmount: 2,
    recruitMaximum: 5,
    recruitUnit: { id: 1, name: 'Piquier' },
  }

  sendState(recruiting, env)

  const [renderedSummary] = summary().childNodes

  expect(renderedSummary).toBeDefined()

  sendState({ ...recruiting }, env)

  expect(summary().childNodes[0]).toBe(renderedSummary)

  const command = env.runtime._vcmiMobileCommand

  command.mockClear()
  await enterQuantity('6')
  await enterQuantity('1.5')

  const quantities = command.mock.calls.map(([, amount]) => amount)

  expect([...new Set(quantities)]).toEqual([0, 1])

  command.mockClear()
  await enterQuantity('5')

  expect(command).toHaveBeenLastCalledWith(31, 5, 0, 0, 0, 0)
})

it('keeps only the active cancellation control while recruiting', async () => {
  const command = env.runtime._vcmiMobileCommand

  sendState({ mode: 'town', turn: true, townName: 'Steadwick' }, env)
  sendState(
    {
      mode: 'recruit',
      turn: true,
      recruitAmount: 1,
      recruitMaximum: 5,
      recruitUnit: { id: 1, name: 'Piquier' },
    },
    env,
  )

  expect(cancelButtons()).toHaveLength(1)

  const [close] = cancelButtons()

  if (close === undefined) {
    throw new Error('Missing close control')
  }

  command.mockClear()
  await player.user.click(close)

  expect(command).toHaveBeenCalledExactlyOnceWith(33, 0, 0, 0, 0, 0)

  sendState({ mode: 'town', turn: true, townName: 'Steadwick' }, env)

  expect(close.isConnected).toBe(false)
})

it('zooms the native castle panorama and restores the entire town', async () => {
  sendState({ mode: 'map', turn: true }, env)
  sendState({ mode: 'town', turn: true, townName: 'Steadwick' }, env)
  vi.advanceTimersByTime(450)
  env.runFrame(500)

  const draws = required(
    required<SceneDrawing>(scene.getContext('2d'), 'scene context').drawImage
      .mock,
    'drawing history',
  ).calls

  const nativeFrame = () =>
    required(
      draws.findLast(([source]) => source === env.canvas),
      'native frame',
    ).slice(1, 5)

  expect(nativeFrame()).toEqual([0, 0, 800, 374])

  const zoom = player.button('＋ Zoom in')
  const command = env.runtime._vcmiMobileCommand

  command.mockClear()
  await player.user.click(zoom)
  env.runFrame(520)

  expect(nativeFrame()[2]).toBeLessThan(800)
  expect(zoom.textContent).toBe('− Zoom out')

  await player.user.click(zoom)
  env.runFrame(540)

  expect(nativeFrame()).toEqual([0, 0, 800, 374])
  expect(zoom.textContent).toBe('＋ Zoom in')
  expect(command).not.toHaveBeenCalled()
})

const adibou = {
  id: 190,
  level: 7,
  rank: 0,
  name: 'Adibou',
  built: true,
  count: 2,
  cost: [0, 0, 0, 0, 0, 0, 3500],
}
const royalAdibou = { ...adibou, id: 191, rank: 1, name: 'Adibou royal' }

it.each<{ language: 'fr' | 'en'; purchase: string; maximum: string }>([
  { language: 'fr', purchase: 'Recruter', maximum: 'Tout' },
  { language: 'en', purchase: 'Recruit', maximum: 'All' },
])(
  'keeps the typed quantity and waits for the full garrison receipt in $language',
  async ({ language, purchase, maximum }) => {
    localeSession.language = language
    setElementSize(root, 390, 844)
    setElementSize(scene, 390, 620, 48, 0)

    const slots = [
      { ...adibou, count: 2 },
      { ...royalAdibou, count: 6 },
      { ...adibou, count: 3 },
    ]
    const town = sampleTownState({ armies: [{ id: 5, slots }] })
    const shop = {
      ...town,
      mode: 'recruit',
      recruitUnit: adibou,
      recruitAmount: 1,
      recruitMaximum: 5,
    }

    const confirm = () => player.button(purchase)

    const max = () => player.button(maximum)

    const command = env.runtime._vcmiMobileCommand

    const showTown = (snapshot: object): void => {
      sendState(snapshot, env)
      vi.advanceTimersByTime(450)
      env.runFrame(500)
      env.runFrame(520)

      expect(root.dataset.mode).toBe('town')
    }

    showTown(town)
    sendState(
      { ...shop, turn: false, recruitAmount: 0, recruitMaximum: 0 },
      env,
    )

    expect(confirm().textContent).toBe(purchase)
    expect(confirm().disabled).toBe(true)
    expect(max().textContent).toBe(maximum)
    expect(max().disabled).toBe(true)

    const amount = quantityField()

    expect(amount.disabled).toBe(true)

    sendState(shop, env)
    await vi.advanceTimersByTimeAsync(50)

    expect(amount.disabled).toBe(false)
    expect(amount.max).toBe('5')

    await enterQuantity('2.5')
    sendState({ ...shop, recruitAmount: 2 }, env)

    expect(amount.value).toBe('2.5')

    command.mockClear()
    await player.user.click(confirm())

    expect(command).not.toHaveBeenCalled()

    await enterQuantity('0')
    command.mockClear()
    await player.user.click(confirm())

    expect(command).not.toHaveBeenCalled()

    await enterQuantity('2')
    command.mockClear()
    await player.user.click(confirm())

    expect(command.mock.calls).toEqual([
      [31, 2, 0, 0, 0, 0],
      [32, 0, 0, 0, 0, 0],
    ])

    const receipt = (total: number) => ({
      ...town,
      armies: [
        {
          id: 5,
          slots: [
            { ...adibou, count: total - 3 },
            { ...royalAdibou, count: 8 },
            slots[2],
          ],
        },
      ],
    })

    showTown(receipt(6))

    expect(screen.queryByText(/^Recrutement confirmé/u)).toBeNull()

    showTown(receipt(7))

    expect(screen.getByText(/Recrutement confirmé : 2 Adibou/u)).toBeTruthy()

    vi.advanceTimersByTime(3000)
    showTown(receipt(7))

    expect(screen.queryByText(/^Recrutement confirmé/u)).toBeNull()
  },
)
