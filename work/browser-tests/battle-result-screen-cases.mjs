import assert from 'node:assert/strict'

export async function assertBattleResultRemount(page, state) {
  const panel = page.locator('.battle-result')
  const confirm = panel.locator('[data-result-confirm]')
  await confirm.tap()
  assert.equal(await confirm.getAttribute('aria-busy'), 'true')
  assert.equal(await confirm.isDisabled(), true)
  const former = await confirm.elementHandle()
  const sent = await page.evaluate(() => window.calls.length)

  await page.evaluate(() => {
    dispatchEvent(new CustomEvent('goonk-state', { detail: { mode: 'map' } }))
  })
  await panel.waitFor({ state: 'detached' })
  await former.evaluate((button) => {
    button.disabled = false
    button.click()
  })
  assert.equal(await page.evaluate(() => window.calls.length), sent)
  await page.evaluate((current) => {
    dispatchEvent(new CustomEvent('goonk-state', { detail: current }))
  }, state)
  await confirm.waitFor({ state: 'visible' })
  assert.equal(await confirm.isDisabled(), false)
  assert.equal(await panel.count(), 1)
  assert.equal(
    await panel.getAttribute('aria-labelledby'),
    await panel.locator('header h2').getAttribute('id'),
  )
}
