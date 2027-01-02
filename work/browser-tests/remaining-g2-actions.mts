import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'

import type { Buffer } from 'node:buffer'
import type { Locator, Page } from 'playwright'
import type {
  Capture,
  ConfiguredPage,
  ListOptions,
  MenuBoundary,
  MenuOptions,
} from './remaining-g2-actions.types.mts'

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name })
const native = (boundary: MenuBoundary, action: number) =>
  boundary.commands.filter(([code]) => code === action)

async function refreshViewport(page: ConfiguredPage): Promise<void> {
  const { width, height } = page.viewportSize()
  await page.setViewportSize({ width: width + 1, height })
  await page.setViewportSize({ width, height })
}

export async function exerciseLists(
  page: ConfiguredPage,
  boundary: MenuBoundary,
  capture: Capture,
  { focusedLists }: ListOptions,
): Promise<Record<string, Buffer | undefined>> {
  const picker = button(page, /^(Choisir le héros|Choose hero)$/)
  const before = button(page, /^Christian(?:\s|$)/)
  const after = button(page, /^Catherine(?:\s|$)/)
  if (focusedLists) await refreshViewport(page)
  if (await picker.isVisible()) await picker.click()
  await expect(before).toHaveAttribute('aria-pressed', 'true')
  await expect(after).toHaveAttribute('aria-pressed', 'false')
  const heroes = await capture()
  await after.click()
  await expect
    .poll(() => native(boundary, 4).map(([, index]) => index))
    .toEqual([1])
  if (await picker.isVisible()) {
    await expect(picker).toContainText('Catherine')
  } else {
    await expect(after).toHaveAttribute('aria-pressed', 'true')
  }
  if (focusedLists) await refreshViewport(page)
  const heroSelected = await capture()
  if (focusedLists) return { heroes, 'hero-selected': heroSelected }
  const townName = /^(Villes|Towns)$/
  const towns = button(page, townName)
  if (await towns.isVisible()) await towns.click()
  else {
    await button(page, /^(Autres actions|More actions)$/).click()
    await page.getByRole('menuitem', { name: townName }).click()
  }
  const sheet = page.getByRole('dialog', {
    name: /Tes villes|Your towns|Your cities/,
  })
  await expect(
    sheet.getByRole('button', { name: 'Bastion Rouge' }),
  ).toBeVisible()
  const blue = sheet.getByRole('button', { name: 'Bastion Bleu' })
  await expect(blue).toBeVisible()
  const townList = await capture()
  await blue.click()
  await expect
    .poll(() => native(boundary, 5).map(([, index]) => index))
    .toEqual([1])
  await expect(sheet).toHaveCount(0)
  await expect(button(page, /^(Construire|Build)$/)).toBeVisible()
  const townSelected = await capture()
  return {
    heroes,
    'hero-selected': heroSelected,
    'town-list': townList,
    'town-selected': townSelected,
  }
}

async function openSettings(
  page: Page,
  locale: MenuOptions['locale'],
): Promise<Locator> {
  const menuToggle = button(page, /^(Menu du jeu|Game menu)$/)
  await menuToggle.tap()
  const name = locale === 'fr' ? 'Héros Goonk' : 'Heroes Goonk'
  const menu = page.getByRole('dialog', { name, exact: true })
  await menu.getByRole('button', { name: /^(Réglages|Settings)$/ }).tap()
  return menu
}

async function captureAtAudioEnd(
  page: Page,
  capture: Capture,
): Promise<Buffer> {
  const notifications = page.getByRole('switch', { name: /notifications/i })
  await notifications.scrollIntoViewIfNeeded()
  const anchor = await notifications.boundingBox()
  assert.ok(anchor)
  await page.mouse.move(
    anchor.x + anchor.width / 2,
    anchor.y + anchor.height / 2,
  )
  await page.mouse.wheel(0, 10000)
  await page.waitForFunction(() => {
    const areas = [
      ...document.querySelectorAll('[role="dialog"], [role="dialog"] *'),
    ]
    const scrollable = areas.filter((area) =>
      /auto|scroll/u.test(getComputedStyle(area).overflowY),
    )

    return (
      scrollable.length > 0 &&
      scrollable.every(
        (area) =>
          Math.abs(area.scrollHeight - area.clientHeight - area.scrollTop) <= 1,
      )
    )
  })
  await expect(notifications).toBeInViewport()
  return capture()
}

export async function exerciseMenu(
  page: Page,
  boundary: MenuBoundary,
  capture: Capture,
  { locale, menuState }: MenuOptions,
): Promise<Record<string, Buffer | null | undefined>> {
  await openSettings(page, locale)
  const sound = page.getByRole('switch', { name: /^(Son|Sound)$/ })
  await sound.scrollIntoViewIfNeeded()
  await expect(sound).toHaveAttribute('aria-checked', 'true')
  await sound.tap()
  await expect(sound).toHaveAttribute('aria-checked', 'false')
  await expect(sound).toBeEnabled()
  if (menuState === 'muted') {
    assert.deepEqual(
      native(boundary, 28)
        .filter(([, , preview]) => preview === 0)
        .map(([, value]) => value),
      [1],
    )
    return { muted: await captureAtAudioEnd(page, capture) }
  }
  const muted = menuState ? null : await captureAtAudioEnd(page, capture)
  await sound.tap()
  await expect(sound).toHaveAttribute('aria-checked', 'true')
  await expect(sound).toBeEnabled()
  const toggles = native(boundary, 28)
    .filter(([, , preview]) => preview === 0)
    .map(([, value]) => value)
  assert.deepEqual(toggles, [1, 0])
  if (menuState === 'unmuted')
    return { unmuted: await captureAtAudioEnd(page, capture) }
  const audible = await captureAtAudioEnd(page, capture)
  await button(page, /^(Fermer(?: le menu)?|Close(?: menu)?)$/).tap()
  const menuToggle = button(page, /^(Menu du jeu|Game menu)$/)
  await menuToggle.tap()
  const start = () => button(page, /^(New game|Nouvelle partie)$/).tap()
  await start()
  const question = page.getByRole('heading', {
    name:
      locale === 'fr'
        ? 'Retourner au menu principal ?'
        : 'Return to main menu?',
    exact: true,
  })
  await expect(question).toBeVisible()
  assert.deepEqual(native(boundary, 71), [])
  await button(page, /^(Fermer(?: le menu)?|Close(?: menu)?)$/).tap()
  await expect(question).toHaveCount(0)
  assert.deepEqual(native(boundary, 71), [])
  await menuToggle.tap()
  await start()
  await expect(question).toBeVisible()
  const confirmation = await capture()
  const confirm = button(
    page,
    /^(Retour au menu principal|Return to main menu|Return to the main menu)$/,
  )
  await confirm.tap()
  await expect(confirm).toBeDisabled()
  await expect.poll(() => native(boundary, 71).length).toBe(1)
  const pending = await capture()
  boundary.resume()
  await expect(question).toHaveCount(0)
  await expect(
    button(page, /^(Nouvelle aventure|New adventure)$/),
  ).toBeVisible()
  return { muted, unmuted: audible, confirmation, 'new-game-pending': pending }
}
