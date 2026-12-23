export async function swipe(page, bridge, start, end) {
  const session = await page.context().newCDPSession(page)
  const send = (type, touchPoints) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints })
  await send('touchStart', [start])
  for (let step = 1; step <= 8; step += 1) {
    const along = (axis) => start[axis] + ((end[axis] - start[axis]) * step) / 8
    await send('touchMove', [{ x: along('x'), y: along('y') }])
    await bridge.settle()
  }
  await send('touchEnd', [])
  await session.detach()
}

export async function restingBox(locator, bridge) {
  let box = await locator.boundingBox()
  for (let still = 0; still < 8; still += 1) {
    await bridge.settle()
    const next = await locator.boundingBox()
    if (next.y !== box.y) still = -1
    box = next
  }
  return box
}
