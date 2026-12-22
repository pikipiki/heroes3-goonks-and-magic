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

const controls = [
  'a',
  'button',
  'input',
  'label',
  'select',
  'summary',
  ...[
    'button',
    'checkbox',
    'combobox',
    'menuitem',
    'option',
    'radio',
    'slider',
    'switch',
    'tab',
  ].map((role) => `[role=${role}]`),
]
export const hoveredControl = `:has(:is(${controls.join(',')}):hover)`

export async function captureWithoutHover(page, options, attempts = 4) {
  const captureRoot = page.getByTestId(/^capture-(?:clear|hovered)-/)
  const hoverState = () => captureRoot.getAttribute('data-testid')
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    await page.mouse.move(0, 0)
    await page.mouse.move(-1, -1)
    const before = await hoverState()
    const image = await page.screenshot(options)
    const after = await hoverState()
    const steady = after === before
    if (steady && (after.includes('clear') || attempt === attempts))
      return image
    console.warn(`Hovered control in capture ${attempt}: ${before}, ${after}.`)
  }
  throw new Error(`The hovered control changed during ${attempts} captures.`)
}
