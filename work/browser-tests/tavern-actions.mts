import type { Locator, Page } from 'playwright'

const CLOSE = { name: /^(?:Close|Fermer)$/u }
const RECRUIT_HEROES = { name: /^(?:Recruit heroes|Recruter des héros)$/u }
const MORE_ACTIONS = {
  name: /^(?:(?:Other|More) actions|Autres actions|Plus d’actions)$/u,
}
const EQUIPMENT = { name: /^(?:Equipment of|Équipement de) /u }
const RECRUIT = { name: /^(?:Recruit|Recruter) /u }
const THIEVES_GUILD = { name: /^(?:Thieves’ Guild|Guilde des voleurs)$/u }

export interface TavernButtons {
  readonly close: Locator
  readonly equipment: Locator
  readonly recruit: Locator
  readonly thievesGuild: Locator
}

export function tavernButtons(page: Page): TavernButtons {
  const tavern = page.getByRole('dialog', { name: /^(?:Tavern|Taverne)$/u })

  return {
    close: tavern.getByRole('button', CLOSE),
    equipment: tavern.getByRole('button', EQUIPMENT),
    recruit: tavern.getByRole('button', RECRUIT),
    thievesGuild: tavern.getByRole('button', THIEVES_GUILD),
  }
}

export async function openTavern(page: Page): Promise<void> {
  const direct = page.getByRole('button', RECRUIT_HEROES)
  const more = page.getByRole('button', MORE_ACTIONS)

  await direct.or(more).first().waitFor()

  if (await direct.isVisible()) {
    await direct.tap()
  } else {
    await more.tap()
    await page.getByRole('menuitem', RECRUIT_HEROES).tap()
  }

  await tavernButtons(page).close.waitFor()
}
