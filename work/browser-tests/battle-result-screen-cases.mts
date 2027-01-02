import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Page } from 'playwright'
import type {} from './material-matrix-globals.d.mts'

const attacker = { name: 'Sylvia', winner: false }
const defender = { name: 'Orrin', winner: true }
const loss = { id: 0, name: 'Pikeman', count: 15 }

export const battleResultScreenCases = [
  [
    'battle-result-defeat',
    {
      mode: 'dialog',
      dialogKind: 'battle-result',
      battleResult: {
        won: false,
        description: 'The army retreats after a hard-fought battle.',
        sides: [
          { ...attacker, losses: [loss, { id: 2, name: 'Archer', count: 5 }] },
          { ...defender, losses: [{ ...loss, count: 1 }] },
        ],
      },
    },
  ],
  [
    'battle-result-no-losses',
    {
      mode: 'dialog',
      dialogKind: 'battle-result',
      battleResult: {
        won: true,
        description: 'The defenders have surrendered.',
        sides: [
          { ...attacker, winner: true, losses: [] },
          { ...defender, winner: false, losses: [] },
        ],
      },
    },
  ],
] satisfies ScreenDefinition[]

export async function assertBattleResultScreen(
  page: Page,
  screen: string,
): Promise<void> {
  const result = page.locator('.battle-result')
  const losses = result.locator('.result-losses')
  await result.waitFor()
  await result.locator('header h2').waitFor()
  assert.equal(await losses.count(), 2)
  const counts = await losses.evaluateAll((lists) =>
    lists.map((list) => list.querySelectorAll('article').length),
  )
  if (screen === 'battle-result-defeat') {
    assert.deepEqual(counts, [2, 1])
    assert.deepEqual(await losses.locator('article strong').allTextContents(), [
      '−15',
      '−5',
      '−1',
    ])
  } else {
    assert.deepEqual(counts, [0, 0])
    assert.equal(await losses.locator('p').count(), 2)
  }
  assert(await result.locator('[data-result-confirm]').isEnabled())
}

export async function assertBattleResultRemount(
  page: Page,
  state: object,
): Promise<void> {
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
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error('Missing confirmation button')
    }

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
