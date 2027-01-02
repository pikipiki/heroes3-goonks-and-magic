import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { PNG } from '../../tests/quality/node_modules/pngjs/lib/png.js'

import type { Buffer } from 'node:buffer'
import type { Locator, Page } from 'playwright'
import type { ScreenCapture } from './qualify-screen-capture.types.mts'
import type { RecruitmentBoundary } from './qualify-town-recruitment.types.mts'

async function expectColor(button: Locator, expected: number[]): Promise<void> {
  await expect
    .poll(async () => {
      const png = PNG.sync.read(
        await button.screenshot({ animations: 'disabled' }),
      )
      const offset =
        (Math.floor(png.height / 2) * png.width + Math.floor(png.width / 2)) * 4

      return Array.from(png.data.subarray(offset, offset + 3))
    })
    .toEqual(expected)
}

export async function observeClassicFort(
  page: Page,
  boundary: RecruitmentBoundary,
  capture: ScreenCapture,
): Promise<Record<string, Buffer>> {
  const panel = page.getByRole('region', {
    name: /Créatures du château|Town creatures|Castle creatures/i,
  })
  const tierOne = panel.getByRole('button', {
    name: /^(Recruter les créatures du niveau|Recruit creatures of (?:level|tier)) 1$/i,
  })
  const tierTwo = panel.getByRole('button', {
    name: /^(Recruter les créatures du niveau|Recruit creatures of (?:level|tier)) 2$/i,
  })
  await expect(panel.getByRole('button')).toHaveCount(2)
  await expectColor(tierOne, [32, 99, 123])
  await expectColor(tierTwo, [129, 63, 37])
  const classic = await capture()

  await tierTwo.press('Enter')
  await expect
    .poll(() => boundary.events)
    .toContainEqual({ kind: 'pointer', args: [213, 223, 1] })
  await expect(panel).toBeHidden()

  const quantity = page.getByRole('spinbutton')
  const total = page.getByRole('paragraph').filter({ hasText: /^Total/ })
  await expect(quantity).toHaveValue('1')
  await expect(quantity).toHaveAttribute('max', '7')
  await expect(total.getByText('75', { exact: true })).toBeVisible()

  await quantity.fill('3')
  await expect
    .poll(() => boundary.events)
    .toContainEqual({ kind: 'command', args: [31, 3, 0, 0, 0, 0] })
  await expect(total.getByText('225', { exact: true })).toBeVisible()
  await expect(total.getByText('75', { exact: true })).toBeHidden()
  const amountThree = await capture()
  await quantity.fill('7')
  await expect
    .poll(() => boundary.events)
    .toContainEqual({ kind: 'command', args: [31, 7, 0, 0, 0, 0] })
  await expect(total.getByText('525', { exact: true })).toBeVisible()
  await expect(total.getByText('225', { exact: true })).toBeHidden()
  const amountSeven = await capture()
  expect(
    boundary.events.filter(
      ({ kind, args }) => kind === 'command' && [32, 61].includes(args[0]),
    ),
  ).toEqual([])

  return {
    'classic-fort': classic,
    'recruit-quantity-three': amountThree,
    'recruit-quantity-seven': amountSeven,
  }
}

export async function observeFamilies(
  page: Page,
  boundary: RecruitmentBoundary,
  capture: ScreenCapture,
): Promise<Record<string, Buffer>> {
  const first = page.getByRole('button', {
    name: /^(Pikeman Gold 60|(Lancier|Piquier) Or 60)$/i,
  })
  const second = page.getByRole('button', {
    name: /^(Archer Wood 1 Gold 75|Arbalétrier Bois 1 Or 75)$/i,
  })
  await expect(
    page.getByRole('heading', { name: /^(Castle|Château) infantry$/ }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: /^(Castle|Château) bowmen$/ }),
  ).toBeVisible()
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  await expect(second).toHaveAttribute('aria-pressed', 'false')
  await expect
    .poll(() => boundary.events)
    .toContainEqual({ kind: 'command', args: [60, 0, 0, 0, 0, 0] })

  await second.press('Enter')
  await expect(second).toHaveAttribute('aria-pressed', 'true')
  await expect(first).toHaveAttribute('aria-pressed', 'false')
  await expect(
    page.getByRole('heading', { name: /^(Archer|Arbalétrier)$/i }),
  ).toBeVisible()
  await expect
    .poll(() => boundary.events)
    .toContainEqual({ kind: 'command', args: [60, 1, 2, 0, 0, 0] })
  expect(
    boundary.events.filter(
      ({ kind, args }) => kind === 'command' && [32, 61].includes(args[0]),
    ),
  ).toEqual([])

  return { 'creature-family-selected': await capture() }
}
