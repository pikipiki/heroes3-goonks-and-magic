import type { Page, Locator } from 'playwright'
import type {
  GestureBox,
  GestureBridge,
  GesturePoint,
} from './touch-gestures.types.mts'

export async function swipe(
  page: Page,
  bridge: GestureBridge,
  start: GesturePoint,
  end: GesturePoint,
): Promise<void> {
  const session = await page.context().newCDPSession(page)
  const send = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    touchPoints: GesturePoint[],
  ) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  await send('touchStart', [start])
  for (let step = 1; step <= 8; step += 1) {
    const along = (axis: keyof GesturePoint) =>
      start[axis] + ((end[axis] - start[axis]) * step) / 8
    await send('touchMove', [{ x: along('x'), y: along('y') }])
    await bridge.settle()
  }
  await send('touchEnd', [])
  await session.detach()
}

export async function restingBox(
  locator: Locator,
  bridge: GestureBridge,
): Promise<GestureBox> {
  let box = await locator.boundingBox()

  if (box === null) {
    throw new Error('Missing initial bounds')
  }

  for (let still = 0; still < 8; still += 1) {
    await bridge.settle()
    const next = await locator.boundingBox()

    if (next === null) {
      throw new Error('Missing bounds after settling')
    }

    if (next.y !== box.y) still = -1
    box = next
  }
  return box
}
