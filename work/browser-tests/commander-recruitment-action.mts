import type { Locator, Page } from 'playwright-core'

export async function revealNativeAction(
  page: Page,
  selector: string,
): Promise<Locator> {
  if (selector !== '[data-ui=hire-commander]') {
    throw new Error('Expected the commander recruitment action')
  }

  const name = /^(?:Hire a commander|Engager un commandant)$/i
  const direct = page.getByRole('button', { name })
  const menu = page.getByRole('menuitem', { name })
  const more = page.getByRole('button', {
    name: /^(?:More actions|Autres actions)$/i,
  })
  const action = direct.or(menu)

  await action.or(more).first().waitFor({ state: 'visible' })

  if (!(await action.isVisible())) {
    await more.tap()
  }

  await action.waitFor({ state: 'visible' })

  return action
}
