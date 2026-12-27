import type { Page } from 'playwright'

const CHOOSE_SAVE = { name: /^(?:Choisir une sauvegarde|Choose save)/u }
const SAVES_WINDOW = { name: /^(?:Partie sauvegardée|Saved game)$/u }
const AUTOSAVE = { name: /Goonk-auto|Sauvegarde automatique|Autosave/u }
const SELECTED_AUTOSAVE = {
  name: /^(?:Supprimer la sauvegarde automatique|Delete autosave)$/u,
}
const RESUME = { name: /^(?:Charger une partie|Load game)$/u }

export async function resumeAutosave(page: Page): Promise<void> {
  const chooseSave = page.getByRole('button', CHOOSE_SAVE)
  const selectedAutosave = page.getByRole('button', SELECTED_AUTOSAVE)

  await chooseSave.waitFor()
  if (!(await selectedAutosave.isVisible())) {
    const picker = page.getByRole('dialog', SAVES_WINDOW)

    await chooseSave.tap()
    await picker.getByRole('button', AUTOSAVE).tap()
    await picker.waitFor({ state: 'hidden' })
  }

  await selectedAutosave.waitFor()
  await page.getByRole('button', RESUME).tap()
}
