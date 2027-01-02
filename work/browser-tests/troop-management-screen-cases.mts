import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Locator, Page } from 'playwright'
import type {} from './material-matrix-globals.d.mts'

const heroId = 1
const unit = {
  id: 0,
  name: 'Pikeman',
  count: 15,
  attack: 4,
  defense: 5,
  damageMin: 1,
  damageMax: 3,
  health: 10,
  speed: 4,
  canDismiss: true,
}
const hero = {
  mode: 'hero',
  heroWindow: {
    id: heroId,
    name: 'Sylvia',
    owned: true,
    level: 1,
    className: 'Knight',
    mana: 10,
    manaLimit: 20,
    primarySkills: [2, 2, 1, 1],
    slots: [],
  },
  armies: [
    {
      id: heroId,
      name: 'Sylvia',
      needsLastStack: true,
      slots: [unit, { ...unit, id: 2, name: 'Archer', count: 3 }],
    },
  ],
  troopDeployment: {
    heroId,
    revision: 21,
    origin: [5, 5],
    troops: [{ slot: 0, name: 'Pikeman', count: 15, maximum: 14 }],
    targets: [
      { direction: 0, x: 5, y: 4, available: true },
      { direction: 1, x: 6, y: 4, available: false },
    ],
  },
}

export const troopManagementScreenCases = [
  'hero-troop-actions',
  'hero-troop-dismiss',
  'hero-troop-deploy',
  'hero-troop-deploy-ready',
  'hero-troop-no-deployment-tile',
].map<ScreenDefinition>((screen) => [
  screen,
  screen === 'hero-troop-no-deployment-tile'
    ? {
        ...hero,
        troopDeployment: {
          ...hero.troopDeployment,
          targets: hero.troopDeployment.targets.map((tile) => ({
            ...tile,
            available: false,
          })),
        },
      }
    : hero,
  '[data-hero-tab=army]',
  '[data-army-slot="0"] .hero-army-slot-name',
])

export async function assertTroopManagementScreen(
  page: Page,
  screen: string,
  language: 'fr' | 'en',
): Promise<void> {
  const firstSlot = page.locator('[data-army-slot="0"]')
  if ((await firstSlot.getAttribute('aria-pressed')) !== 'true') {
    await firstSlot.locator('.hero-army-slot-name').tap()
  }
  const manage = page.locator('[data-hero-manage-troops]')
  const french = language === 'fr'
  const more = page.getByRole('button', {
    name: french ? 'Autres actions' : 'More actions',
    exact: true,
  })
  await manage.or(more).filter({ visible: true }).first().waitFor()
  if (!(await manage.isVisible())) {
    await more.press('Enter')
  }
  await manage.tap()
  const actions = page.locator('.troop-actions-page')
  await actions
    .getByRole('heading', {
      name: language === 'fr' ? 'Gérer la troupe' : 'Manage troop',
      exact: true,
    })
    .waitFor()
  const leave = actions.locator('[data-troop-action=leave]')
  const dismiss = actions.locator('[data-troop-action=dismiss]')
  const noTile = screen === 'hero-troop-no-deployment-tile'
  assert.equal(await leave.isEnabled(), !noTile)
  assert(await dismiss.isEnabled())
  if (noTile) {
    assert.match(
      await actions.innerText(),
      language === 'fr' ? /une case adjacente libre/ : /an empty adjacent tile/,
    )
    assert.equal(await page.locator('.troop-deployment-page').count(), 0)
  }

  if (screen.startsWith('hero-troop-deploy')) {
    await leave.press('Enter')
    const deployment = page.locator('.troop-deployment-page')
    await deployment
      .getByRole('heading', {
        name: language === 'fr' ? 'Laisser une troupe' : 'Leave troops',
        exact: true,
      })
      .waitFor()
    await actions.waitFor({ state: 'hidden' })
    assert(await deployment.locator('[data-deploy-direction="1"]').isDisabled())
    const confirm = deployment.locator('[data-deploy-confirm]')
    assert(await confirm.isDisabled())
    if (screen === 'hero-troop-deploy-ready') {
      await deployment.locator('[data-deploy-direction="0"]').press('Enter')
      assert(await confirm.isEnabled())
    }
    await focusPanel(page, deployment, '[data-deploy-count]')
  } else {
    if (screen === 'hero-troop-dismiss') {
      await dismiss.press('Enter')
      assert(await actions.locator('[data-troop-action=confirm]').isEnabled())
    }
    await focusPanel(page, actions, 'header [data-ui-header-close]')
  }
  assert.equal(
    await page.evaluate(() =>
      calls.some(([command]) => command === 110 || command === 113),
    ),
    false,
  )
}

async function focusPanel(
  page: Page,
  panel: Locator,
  selector: string,
): Promise<void> {
  await page.mouse.move(2, 2)
  await page.keyboard.press('Tab')
  await panel.locator(selector).focus()
  await panel.evaluate(async (element) => {
    const finite = element
      .getAnimations({ subtree: true })
      .filter((animation) =>
        Number.isFinite(animation.effect?.getComputedTiming().endTime),
      )
    await Promise.allSettled(finite.map((animation) => animation.finished))
  })
}
