import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Page } from 'playwright'
import type { Henchman } from '../../src/browser/henchman-sheet.types.mts'
import type {} from './material-matrix-globals.d.mts'

const companion = {
  id: 2,
  name: 'Archer',
  slot: 0,
  count: 15,
  attack: 6,
  defense: 5,
  damageMin: 2,
  damageMax: 3,
  health: 10,
  speed: 4,
}
const training = {
  revision: 1,
  bannerEnabled: true,
  candidates: [
    { ...companion, available: true },
    { ...companion, id: 4, slot: 1, name: 'Griffin', available: false },
  ],
}
const trained = {
  ...training,
  revision: 2,
  unit: companion,
  level: 4,
  experience: 915,
  nextLevel: 85,
  bannerStyle: 1,
  canReturnBanner: true,
  stackExperienceEnabled: true,
  stackExperience: 600,
  rank: 2,
  replacementLossPercent: 25,
}

export const henchmanScreenCases = (
  [
    ['hero-henchman-choose', training],
    ['hero-henchman-banner', { ...trained, alive: true }],
    [
      'hero-henchman-held-banner',
      { ...trained, alive: true, bannerStyle: -1, canEquipHeldBanner: true },
    ],
    [
      'hero-henchman-resurrect',
      {
        ...trained,
        alive: false,
        canResurrect: false,
        resurrectionCost: 500,
      },
    ],
    [
      'hero-henchman-resurrect-available',
      {
        ...trained,
        alive: false,
        canResurrect: true,
        reviveAnywhere: true,
        resurrectionCost: 500,
        returnToArmy: false,
      },
    ],
  ] satisfies [string, Henchman][]
).map<ScreenDefinition>(([screen, henchman]: [string, Henchman]) => [
  screen,
  {
    mode: 'hero',
    heroWindow: {
      id: 1,
      name: 'Sylvia',
      className: 'Knight',
      owned: true,
      level: 4,
      slots: [],
      backpack: [],
      ...(henchman.canEquipHeldBanner
        ? { picked: { name: 'Warlord’s Banner', icon: 28 } }
        : {}),
      henchman,
    },
  },
])

async function selectHenchmanSection(page: Page): Promise<void> {
  const sectionTab = page.locator('[data-hero-tab="henchman"]:visible')
  const sectionSelect = page.locator('.hero-bag-tabs .MuiSelect-select:visible')
  const sectionMenu = page.locator('.mobile-top > [data-ui-hero-tabs]:visible')
  await sectionTab.or(sectionSelect).or(sectionMenu).first().waitFor()
  if (await sectionSelect.isVisible()) {
    await sectionSelect.tap()
    await page.locator('.MuiMenuItem-root[data-value="henchman"]').tap()
  } else if (await sectionMenu.isVisible()) {
    await sectionMenu.tap()
    await page.locator('[data-ui-hero-tab="henchman"]').tap()
  } else {
    await sectionTab.tap()
  }
}

export async function assertHenchmanScreen(
  page: Page,
  screen: string,
  language: string,
): Promise<void> {
  await selectHenchmanSection(page)
  const panel = page.locator('.henchman-sheet')
  const french = language === 'fr'
  await panel
    .getByRole('heading', {
      name: french ? 'Compagnon' : 'Henchman',
      exact: true,
    })
    .waitFor()

  const candidate = panel.locator('[data-henchman-action="0"]')
  assert.equal(await candidate.count(), 2)
  const heldBanner = screen === 'hero-henchman-held-banner'
  assert.equal(await candidate.first().isEnabled(), !heldBanner)
  assert(await candidate.last().isDisabled())
  if (screen === 'hero-henchman-choose') {
    assert.equal(await panel.locator('.creature-stats').count(), 0)
  } else if (heldBanner) {
    const give = panel.locator('[data-henchman-action="6"]')
    assert.equal(
      await give.textContent(),
      french ? 'Donner la bannière portée' : 'Give held banner',
    )
    assert(await give.isEnabled())
    assert(await panel.locator('[data-henchman-action="1"]').isDisabled())
    assert(await panel.locator('[data-henchman-action="3"]').isDisabled())
  } else {
    const activeStyle = panel.locator(
      '[data-henchman-action="4"][aria-pressed="true"]',
    )
    assert.equal(await activeStyle.textContent(), french ? 'Attaque' : 'Attack')
    assert(await activeStyle.isDisabled())
    assert(await panel.locator('[data-henchman-action="5"]').isEnabled())
    const resurrect = panel.locator('[data-henchman-action="2"]')
    if (screen.startsWith('hero-henchman-resurrect')) {
      const available = screen === 'hero-henchman-resurrect-available'
      assert.equal(await resurrect.isEnabled(), available)
      assert.match(await resurrect.innerText(), /500 (or|gold)/)
      if (available) {
        assert.match(
          await panel.innerText(),
          french
            ? /Tu peux ressusciter ton compagnon ici/
            : /You can resurrect your henchman here/,
        )
        assert.match(
          await panel.innerText(),
          french
            ? /le précédent compagnon quitte le héros/
            : /the previous henchman leaves the hero/,
        )
      }
    } else assert.equal(await resurrect.count(), 0)
  }
  assert.equal(
    await page.evaluate(() => calls.some(([command]) => command === 112)),
    false,
  )
}
