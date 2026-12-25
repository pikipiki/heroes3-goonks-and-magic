import english from '../../src/i18n/wog-rules.en.json' with { type: 'json' }
import french from '../../src/i18n/wog-rules.fr.json' with { type: 'json' }
import type { Locator, Page } from 'playwright'

const BROWSE_MAPS = { name: /(?:Browse maps|Parcourir les cartes)/u }
const START = { name: /^(?:Start adventure|Commencer l’aventure)$/u }
const RULES = { name: 'Options WoG' }
const RULE_VALUES = [-1, 1, 0]

export async function chooseScenario(page: Page, name: string): Promise<void> {
  await page.getByRole('button', BROWSE_MAPS).click()

  const picker = page.getByRole('dialog')

  await picker.getByRole('searchbox').fill(name)
  await picker.getByRole('button', { name }).first().click()
  await picker.waitFor({ state: 'hidden' })
}

function ruleGroup(page: Page, rule: number): Locator {
  const [group, frenchGroup] = [english, french].map((titles) =>
    page.getByRole('radiogroup', {
      name: titles[rule]?.title ?? '',
      exact: true,
    }),
  )

  if (!group || !frenchGroup) {
    throw new Error(`Unknown WoG rule ${rule}`)
  }

  return group.or(frenchGroup)
}

export async function chooseWogRule(
  page: Page,
  rule: number,
  value: number,
): Promise<void> {
  const rules = page.getByRole('button', RULES)

  if ((await rules.getAttribute('aria-expanded')) !== 'true') {
    await rules.click()
  }

  await ruleGroup(page, rule)
    .getByRole('radio')
    .nth(RULE_VALUES.indexOf(value))
    .click()
}

export async function startAdventure(page: Page): Promise<void> {
  await page.getByRole('button', START).click()
}
