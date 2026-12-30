import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'

import type { Buffer } from 'node:buffer'
import type { Page } from 'playwright'
import type { CampaignBonusBoundary } from './qualify-campaign-bonus-action.types.mts'

export async function observeBonus(
  page: Page,
  boundary: CampaignBonusBoundary,
  capture: () => Promise<Buffer>,
): Promise<Record<string, Buffer>> {
  const panel = page.getByRole('region', {
    name: /^(Campaign setup|Préparer la campagne)$/,
  })
  const pikemen = panel.getByRole('button', { name: /^14 (Pikemen|Lanciers)$/ })
  const wood = panel.getByRole('button', { name: /^10 (Wood|Bois)$/ })
  const start = panel.getByRole('button', {
    name: /^(Start scenario|Démarrer le scénario)$/,
  })
  const status = panel.getByRole('status')

  await expect(start).toBeDisabled()
  await expect(pikemen).toHaveAttribute('aria-pressed', 'false')
  await expect(wood).toHaveAttribute('aria-pressed', 'false')
  const initial = await capture()

  await wood.press('Enter')
  await expect.poll(() => boundary.commands).toEqual([[66, 1, 0, 0, 0, 0]])
  await expect(start).toBeDisabled()
  await expect(wood).toHaveAttribute('aria-pressed', 'false')

  boundary.acknowledgements[1].resolve()
  await expect(start).toBeEnabled()
  await expect(wood).toHaveAttribute('aria-pressed', 'true')
  await expect(pikemen).toHaveAttribute('aria-pressed', 'false')
  await expect(status).toHaveText(/^(Ready to play|Prêt à jouer)$/)
  const woodSelected = await capture()

  await pikemen.press('Enter')
  await expect
    .poll(() => boundary.commands)
    .toEqual([
      [66, 1, 0, 0, 0, 0],
      [66, 0, 0, 0, 0, 0],
    ])
  await expect(wood).toHaveAttribute('aria-pressed', 'true')
  await expect(pikemen).toHaveAttribute('aria-pressed', 'false')

  boundary.acknowledgements[0].resolve()
  await expect(pikemen).toHaveAttribute('aria-pressed', 'true')
  await expect(wood).toHaveAttribute('aria-pressed', 'false')
  await expect(start).toBeEnabled()
  return {
    'bonus-unselected': initial,
    'bonus-wood-acknowledged': woodSelected,
    'bonus-pikemen-acknowledged': await capture(),
  }
}
