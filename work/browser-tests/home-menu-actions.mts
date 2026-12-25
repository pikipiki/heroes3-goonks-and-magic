import type { Page } from 'playwright'

const ONLINE = { name: /^(?:Multijoueur|Multiplayer)$/u }
const HOSTED_SERVER = { name: /^(?:Serveur dédié|Dedicated server)$/u }

export async function openHostedMatches(page: Page): Promise<void> {
  await page.getByRole('button', ONLINE).press('Enter')
  await page.getByRole('button', HOSTED_SERVER).press('Enter')
}
