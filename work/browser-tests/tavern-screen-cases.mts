import assert from 'node:assert/strict'
import { tavernButtons } from './tavern-actions.mts'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Page } from 'playwright'

const tavern = {
  mode: 'dialog',
  dialogKind: 'tavern',
  turn: true,
  tavern: { cost: 2500, canRecruit: false },
}

const tavernHeroes = {
  0: { id: 8, name: 'Melodia', className: 'Druid', level: 2 },
  1: { id: 9, name: 'Ryland', className: 'Ranger', level: 1 },
}

export const tavernScreenCases = [
  ['tavern-empty', tavern],
  ['tavern-recruitment-unavailable', { ...tavern, tavernHeroes }],
  [
    'tavern-rumor-open',
    {
      ...tavern,
      tavernHeroes,
      tavern: {
        ...tavern.tavern,
        canRecruit: true,
        rumor:
          'Travelers have seen a large force of goblins guarding the road near the ruins, beyond the bridge.',
      },
    },
  ],
] satisfies ScreenDefinition[]

export async function assertTavernScreen(
  page: Page,
  screen: string,
  language: string,
): Promise<void> {
  const tavernPanel = page.locator('.mobile-tavern')
  const { close, recruit: hire } = tavernButtons(page)
  await tavernPanel.waitFor({ state: 'visible' })
  assert.equal(await close.count(), 1)
  const french = language === 'fr'
  if (screen === 'tavern-empty') {
    assert.equal(await hire.count(), 0)
    const message = french
      ? 'Aucun héros à recruter.'
      : 'No heroes available for hire.'
    await tavernPanel.getByText(message, { exact: true }).waitFor()
    return
  }
  assert.equal(await hire.count(), 2)
  if (screen === 'tavern-recruitment-unavailable') {
    assert.deepEqual(
      await hire.evaluateAll<boolean[], undefined, HTMLButtonElement>(
        (buttons) => buttons.map((button) => button.disabled),
      ),
      [true, true],
    )
    const reason = french
      ? 'Recrutement indisponible.'
      : 'Recruitment unavailable.'
    assert.equal(await tavernPanel.getByRole('status').textContent(), reason)
    return
  }
  await tavernPanel
    .getByRole('button', { name: /^(?:Rumor|Rumeur)$/u })
    .press('Enter')
  await tavernPanel.locator('.MuiCollapse-entered').waitFor()
  await tavernPanel.getByText('beyond the bridge').waitFor()
  assert.equal(await hire.first().isEnabled(), true)
}
