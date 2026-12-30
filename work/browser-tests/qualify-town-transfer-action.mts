import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'

import type { Buffer } from 'node:buffer'
import type { Page } from 'playwright'
import type { ArmyTransferBoundary } from './qualify-town-transfer-action.types.mts'

const royalPikeman = { id: 20, name: 'Royal Pikeman', count: 40 }
const archer = { id: 21, name: 'Archer', count: 1 }
const garrison = {
  id: 1,
  name: 'Goonkbourg',
  slots: [royalPikeman, null, archer],
}
const visitor = {
  id: 2,
  name: 'Sylvia',
  slots: [{ ...royalPikeman, count: 11 }],
  needsLastStack: true,
}
export const initialArmyTown = {
  mode: 'town',
  turn: true,
  day: 2,
  townId: 1,
  armyTownId: 1,
  townName: 'Goonkbourg',
  towns: [{ id: 1, name: 'Goonkbourg' }],
  buildings: [],
  armies: [garrison, visitor],
  resources: [10, 11, 12, 13, 14, 15, 3000, 20],
}
export const afterArmyTransfer = {
  ...initialArmyTown,
  armies: [
    { ...garrison, slots: [] },
    { ...visitor, slots: [{ ...royalPikeman, count: 51 }, archer] },
  ],
}

export async function observeArmyTransfer(
  page: Page,
  boundary: ArmyTransferBoundary,
  capture: () => Promise<Buffer>,
): Promise<Record<string, Buffer>> {
  await expect(
    page.getByRole('button', { name: /^(Construire|Build)$/ }),
  ).toBeVisible()
  const armyName =
    /^(Armée|Armées|Army|Armies|Organiser les armées|Organize armies)$/i
  const action = page.getByRole('button', { name: armyName })
  if (await action.isVisible()) await action.tap()
  else {
    await page
      .getByRole('button', { name: /^(Autres actions|More actions)$/ })
      .tap()
    await page.getByRole('menuitem', { name: armyName }).tap()
  }
  const panel = page.getByRole('dialog', {
    name: /Organiser les armées|Organize armies/,
  })
  const hero = panel.getByRole('region', { name: 'Sylvia', exact: true })
  const town = panel.getByRole('region', { name: /^(?:Goonkbourg|Goonkburg)$/ })
  const transfer = hero.getByRole('button', {
    name: /(?:Goonkbourg|Goonkburg).*Sylvia/,
  })
  await expect(transfer).toBeEnabled()
  await expect(
    hero.getByRole('button', { name: /11 (créatures|creatures)/ }),
  ).toBeVisible()
  await expect(
    town.getByRole('button', { name: /40 (créatures|creatures)/ }),
  ).toBeVisible()
  await transfer.tap()
  await expect.poll(() => boundary.commands).toEqual([[58, 1, 2]])
  await expect(transfer).toHaveAttribute('aria-busy', 'true')
  await expect(
    hero.getByRole('button', { name: /11 (créatures|creatures)/ }),
  ).toBeVisible()
  const pending = await capture()
  boundary.acknowledge.resolve()
  await expect(
    hero.getByRole('button', { name: /51 (créatures|creatures)/ }),
  ).toBeVisible()
  await expect(
    hero.getByRole('button', {
      name: /(?:Archer|Arbalétrier), 1 (créatures|creatures)/,
    }),
  ).toBeVisible()
  await expect(
    town.getByRole('button', { name: /40 (créatures|creatures)/ }),
  ).toHaveCount(0)
  await expect(transfer).not.toHaveAttribute('aria-busy', 'true')
  await expect(transfer).toBeDisabled()
  return {
    'transfer-pending': pending,
    'transfer-acknowledged': await capture(),
  }
}
