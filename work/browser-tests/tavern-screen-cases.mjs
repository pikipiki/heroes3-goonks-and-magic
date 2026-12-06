import assert from 'node:assert/strict'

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
]

export async function assertTavernScreen(page, screen, language) {
  const tavernPanel = page.locator('.mobile-tavern')
  await tavernPanel.waitFor({ state: 'visible' })
  assert.equal(await tavernPanel.locator('[data-tavern-close]').count(), 1)
  const hire = tavernPanel.locator('[data-tavern-recruit]')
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
      await hire.evaluateAll((buttons) =>
        buttons.map((button) => button.disabled),
      ),
      [true, true],
    )
    const reason = french
      ? 'Recrutement indisponible.'
      : 'Recruitment unavailable.'
    assert.equal(await tavernPanel.getByRole('status').textContent(), reason)
    return
  }
  const accordion = tavernPanel.locator('[data-ui-accordion-summary]')
  await accordion.press('Enter')
  await tavernPanel.locator('.MuiCollapse-entered').waitFor()
  assert.match(
    await tavernPanel.locator('[data-ui-accordion-content]').textContent(),
    /beyond the bridge/,
  )
  assert.equal(await hire.first().isEnabled(), true)
}
