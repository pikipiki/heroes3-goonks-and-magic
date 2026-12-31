import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { knownQuality } from '../../generated/web/relief/graphics/known-quality.mjs'
import { openReliefScreen } from '../../generated/web/relief/graphics/relief-screen.mjs'
import {
  createFakeContext,
  createFakePage,
} from './relief/graphics-fixtures.mts'

import type { ReliefSession } from '../../src/browser/relief/contracts/graphics.types.mts'

const LOSSES = ['high', 'high', 'light', 'light']

function smallTexture(): number {
  return 1024
}

function giveNothing(): null {
  return null
}

function accept(): boolean {
  return true
}

beforeEach(() => {
  knownQuality.start('light')
  knownQuality.start('high')
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function openScreen(
  answers: Readonly<Record<string, unknown>> = {},
  failure?: Error,
) {
  const { context } = createFakeContext(answers)
  const page = createFakePage(() => context)
  const painter = {
    resize: vi.fn<(size: object, quality: string) => void>(),
    paint: vi.fn(),
  }
  const prepare = vi.fn(() =>
    failure ? Promise.reject(failure) : Promise.resolve(painter),
  )
  const onLeave = vi.fn()
  const onShown = vi.fn()
  const session: ReliefSession | undefined = openReliefScreen({
    host: page.host,
    quality: 'high',
    prepare,
    onShown,
    onLeave,
  })

  async function shown(): Promise<void> {
    session?.wake()
    await vi.waitFor(() => {
      expect(onShown).toHaveBeenLastCalledWith(true)
    })
  }

  return { ...page, onLeave, onShown, painter, prepare, session, shown }
}

it('shows the picture once ready and follows the device', async () => {
  const screen = openScreen()

  await screen.shown()
  screen.session?.push({ x: 1, y: 0 })
  screen.announce('deviceorientation', { beta: 40, gamma: 5 })
  screen.announce('deviceorientation', { beta: null, gamma: null })
  screen.announce('visibilitychange')
  screen.changeSize()
  screen.advance(20, 20)

  expect(screen.isShown()).toBe(true)
  expect(screen.painter.paint).toHaveBeenCalledTimes(2)
  expect(screen.painter.resize).toHaveBeenCalledTimes(2)
})

it('keeps the scene ready while it rests', async () => {
  const { isShown, isWaiting, prepare, session, shown } = openScreen()

  expect(session?.isReady()).toBe(false)

  await shown()
  session?.rest()

  expect(isShown()).toBe(false)
  expect(isWaiting()).toBe(false)
  expect(session?.isReady()).toBe(true)

  session?.wake()

  expect(isShown()).toBe(true)
  expect(prepare).toHaveBeenCalledOnce()
})

it('leaves nothing behind once closed', async () => {
  const screen = openScreen()

  await screen.shown()
  screen.session?.close()

  expect(screen.isShown()).toBe(false)
  expect(screen.onShown).toHaveBeenLastCalledWith(false)
  expect(screen.isWaiting()).toBe(false)
  expect(screen.isFollowed()).toBe(false)
})

it('names the obstacle on a device that cannot show the scene', () => {
  const { onLeave, session } = openScreen({ getParameter: smallTexture })

  expect(session).toBeUndefined()
  expect(onLeave).toHaveBeenCalledWith('memory')

  createFakePage(() => null)
  openReliefScreen({ onLeave })

  expect(onLeave).toHaveBeenLastCalledWith('webgl')
})

it('starts again after a loss, then in light quality, then gives up', async () => {
  const screen = openScreen()

  for (const quality of LOSSES) {
    await screen.shown()

    expect(screen.painter.resize.mock.lastCall?.[1]).toBe(quality)

    screen.announce('webglcontextlost')
    screen.changeSize()
    screen.announce('visibilitychange')
    screen.session?.push({ x: 0, y: 0 })

    expect(screen.onShown).toHaveBeenLastCalledWith(false)

    screen.announce('webglcontextrestored')
  }

  expect(screen.onLeave).toHaveBeenCalledExactlyOnceWith('lost')
})

it('goes back to the usual picture when the scene fails', async () => {
  const report = vi.spyOn(console, 'error').mockReturnValue()
  const { onLeave } = openScreen({}, new Error('no picture'))

  await vi.waitFor(() => {
    expect(onLeave).toHaveBeenCalledWith('failed')
  })

  expect(report).toHaveBeenCalledOnce()
})

it('waits quietly when the loss itself interrupts the preparation', async () => {
  const { onLeave, prepare } = openScreen(
    { isContextLost: accept },
    new Error('interrupted'),
  )

  await expect(prepare.mock.results[0]?.value).rejects.toThrow('interrupted')
  expect(onLeave).not.toHaveBeenCalled()
})

it('forgets a scene that is ready after the screen is closed', async () => {
  const { onShown, painter, prepare, session } = openScreen()

  session?.close()
  await prepare.mock.results[0]?.value

  expect(painter.resize).not.toHaveBeenCalled()
  expect(onShown).not.toHaveBeenCalledWith(true)
})

it('leaves at once after a loss at rest, and comes back lighter', async () => {
  const { announce, onLeave, prepare, session, shown } = openScreen({
    isContextLost: accept,
  })

  await prepare.mock.results[0]?.value
  await shown()
  session?.rest()
  announce('webglcontextlost')

  expect(onLeave).toHaveBeenCalledExactlyOnceWith('lost')
  expect(knownQuality.start('high').quality).toBe('light')

  knownQuality.lighten()

  expect(knownQuality.start('high').quality).toBe('light')
})

it('gives its graphics memory back once closed', async () => {
  const loseContext = vi.fn()
  const { session, shown } = openScreen({
    getExtension: vi.fn(() => ({ loseContext })),
  })

  await shown()
  session?.close()

  expect(loseContext).toHaveBeenCalledOnce()
})

it('closes without the optional memory release', async () => {
  const { isShown, session, shown } = openScreen({ getExtension: giveNothing })

  await shown()
  session?.close()

  expect(isShown()).toBe(false)
})
