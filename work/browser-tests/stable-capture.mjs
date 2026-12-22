export const stableCaptureArgs = {
  chromium: ['--disable-lcd-text'],
}

export function launchForCapture(engine, options = {}) {
  const shared = stableCaptureArgs[engine.name()] ?? []
  return engine.launch({
    headless: true,
    ...options,
    args: [...shared, ...(options.args ?? [])],
  })
}

export async function captureWithoutHover(page, options, attempts = 3) {
  await page.mouse.move(-1, -1)
  const captureRoot = page.getByTestId(/^capture-/)
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    await page.getByTestId(/^capture-clear-/).waitFor({ state: 'attached' })
    const before = await captureRoot.getAttribute('data-testid')
    const image = await page.screenshot(options)
    const after = await captureRoot.getAttribute('data-testid')
    if (after === before) return image
    console.warn(
      `A control was hovered during capture ${attempt}: ${before}, ${after}.`,
    )
  }
  throw new Error(`A control stayed hovered during ${attempts} captures.`)
}
