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
