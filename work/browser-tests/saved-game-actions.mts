import type { Page } from 'playwright'

const SAVES_CARD = { name: /^(?:Partie sauvegardée|Saved adventure)/u }
const SAVES_WINDOW = { name: /^(?:Partie sauvegardée|Saved game)$/u }
const AUTOSAVE = { name: /Goonk-auto|Sauvegarde automatique|Autosave/u }
const RESUME = { name: /^(?:Charger une partie|Load game)$/u }

export async function resumeAutosave(page: Page): Promise<void> {
  await page.getByRole('button', SAVES_CARD).click()
  await page
    .getByRole('dialog', SAVES_WINDOW)
    .getByRole('button', AUTOSAVE)
    .click()
  await page.getByRole('button', RESUME).click()
}
