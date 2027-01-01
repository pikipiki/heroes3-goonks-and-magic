import { required } from '../../src/browser/required-value.mts'
import type { LaunchOptions, Page } from 'playwright-core'
import type { CapturePage } from './stable-capture.types.mts'

export type { CapturePage } from './stable-capture.types.mts'

export const stableCaptureArgs: Readonly<Record<string, readonly string[]>> = {
  chromium: ['--disable-lcd-text'],
}

export function launchForCapture<Result>(
  engine: { name(): string; launch(options: LaunchOptions): Result },
  options: LaunchOptions = {},
): Result {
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

export async function captureWithoutHover<Image>(
  page: CapturePage<Image>,
  options?: Parameters<Page['screenshot']>[0],
  attempts = 4,
): Promise<Image> {
  const captureRoot = page.getByTestId(/^capture-(?:clear|hovered)-/)

  const hoverState = () => captureRoot.getAttribute('data-testid')

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    await page.mouse.move(0, 0)
    await page.mouse.move(-1, -1)
    const before = await hoverState()
    const image = await page.screenshot(options)
    const after = await hoverState()
    if (after === before && required(after, 'capture state').includes('clear'))
      return image

    console.warn(`Hovered control in capture ${attempt}: ${before}, ${after}.`)
  }

  throw new Error(`A control stayed hovered during ${attempts} captures.`)
}
