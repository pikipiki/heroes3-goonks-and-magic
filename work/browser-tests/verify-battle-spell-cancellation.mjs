import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export async function verifySpellCancellation({
  page,
  wait,
  combatSnapshot,
  tapAction,
  engine,
  language,
  viewport,
  output,
}) {
  const opening = await combatSnapshot()
  assert(Number.isInteger(opening.heroMana) && opening.heroMana > 0)

  await tapAction('battle-magic')
  await wait(() => goonkMobileState.mode === 'spellbook')
  await page.getByRole('button', { name: /(?:magic arrow|flèche magique).*mana/i }).tap()
  await page.getByRole('button', { name: /(?:choose target|choisir une cible).*mana/i }).tap()
  await wait(() => goonkMobileState.mode === 'battle' && goonkMobileState.spellTargeting)
  const targeting = await combatSnapshot()
  assert.equal(targeting.heroMana, opening.heroMana)
  const cancel = page.getByRole('button', { name: /^(?:cancel spell|annuler le sort)$/i })
  assert.equal(await cancel.isEnabled(), true)
  await page.screenshot({ path: join(output, 'targeting.png'), animations: 'disabled' })
  await cancel.tap()
  await wait(
    (actor) => goonkMobileState.mode === 'battle' &&
      !goonkMobileState.spellTargeting &&
      goonkMobileState.canAct &&
      goonkMobileState.activeStack === actor,
    opening.activeStack,
  )
  const restored = await combatSnapshot()
  assert.deepEqual(restored, opening)
  await cancel.waitFor({ state: 'hidden' })
  const orders = page.getByRole('button', { name: /^(?:wait|attendre)$/i })
  if (!(await orders.isVisible())) await page.getByRole('button', { name: /^(?:more|plus)$/i }).tap()
  await orders.waitFor({ state: 'visible' })
  assert.equal(await orders.isEnabled(), true)
  await page.screenshot({ path: join(output, 'creature-orders.png'), animations: 'disabled' })
  const proof = { engine, language, viewport, opening, targeting, restored, creatureOrdersEnabled: true }
  await writeFile(join(output, 'receipt.json'), JSON.stringify(proof, null, 2) + '\n')
  console.log('PASS native spell cancellation restores creature orders without spending mana')
}
