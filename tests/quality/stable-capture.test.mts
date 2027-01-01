import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  captureWithoutHover,
  launchForCapture,
} from '../../work/browser-tests/stable-capture.mts'

import type { MockInstance } from 'vitest'
import type { CapturePage } from '../../work/browser-tests/stable-capture.mts'

let warning: MockInstance<typeof console.warn>

beforeEach(() => {
  warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

function hoverPage(states: string[]): CapturePage<string> {
  let image = 0

  return {
    mouse: { move: vi.fn<CapturePage<string>['mouse']['move']>() },
    getByTestId: () => ({
      getAttribute: async () => `capture-${states.shift()}`,
    }),
    screenshot: vi.fn(async () => `image-${(image += 1)}`),
  }
}

it('keeps the first capture taken without a hovered control', async () => {
  const page = hoverPage(['clear-1', 'clear-1'])
  const options = { path: 'screen.png' }

  await expect(captureWithoutHover(page, options)).resolves.toBe('image-1')
  expect(page.screenshot).toHaveBeenCalledExactlyOnceWith(options)
  expect(page.mouse.move).toHaveBeenLastCalledWith(-1, -1)
  expect(warning).not.toHaveBeenCalled()
})

it('captures again when a control is hovered or changes during the capture', async () => {
  const page = hoverPage([
    'hovered-1',
    'hovered-1',
    'hovered-1',
    'clear-2',
    'clear-2',
    'clear-2',
  ])

  await expect(captureWithoutHover(page)).resolves.toBe('image-3')
  expect(warning).toHaveBeenCalledTimes(2)
})

it('refuses a control that stays hovered during every capture', async () => {
  const page = hoverPage(['hovered-1', 'hovered-1', 'hovered-1', 'hovered-1'])

  await expect(captureWithoutHover(page, {}, 2)).rejects.toThrow(
    'A control stayed hovered during 2 captures.',
  )
})

it('refuses a screen whose hovered control never settles', async () => {
  const page = hoverPage(['clear-1', 'hovered-1', 'hovered-1', 'clear-2'])

  await expect(captureWithoutHover(page, {}, 2)).rejects.toThrow(
    'A control stayed hovered during 2 captures.',
  )
})

it.each([
  ['chromium', ['--disable-lcd-text', '--mute-audio']],
  ['webkit', ['--mute-audio']],
])('launches %s with its capture options', async (name, args) => {
  const launch = vi.fn<(options: { args?: string[] }) => void>()

  launchForCapture({ name: () => name, launch }, { args: ['--mute-audio'] })
  launchForCapture({ name: () => name, launch })

  expect(launch).toHaveBeenNthCalledWith(1, { headless: true, args })
  expect(launch).toHaveBeenNthCalledWith(2, {
    headless: true,
    args: args.slice(0, -1),
  })
})
