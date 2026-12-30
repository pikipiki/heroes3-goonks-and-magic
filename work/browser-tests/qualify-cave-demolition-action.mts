import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'

import type { Page } from 'playwright'

import type {
  DemolitionTown,
  DemolitionTownState,
} from './qualify-cave-demolition-action.types.mts'
import type {
  ScreenCapture,
  ScreenCaptures,
  ScreenCommandBoundary,
} from './qualify-screen-capture.types.mts'

export function projectTown(snapshot: DemolitionTown): DemolitionTownState {
  const {
    mode,
    day,
    townName,
    townFaction,
    resources,
    resourceTypes,
    caveBuilder,
  } = snapshot
  return {
    mode,
    day,
    townName,
    townFaction,
    resources,
    resourceTypes,
    caveBuilder,
    turn: true,
    sessionState: 6,
    armyTownId: caveBuilder.town,
    buildings: [],
  }
}

export async function observeDemolition(
  page: Page,
  locale: string,
  boundary: ScreenCommandBoundary<readonly number[]>,
  capture: ScreenCapture,
): Promise<ScreenCaptures> {
  const builder = page.getByRole('button', { name: /^(Bâtisseur|Builder)$/ })
  await builder.tap()
  const panel = page.getByRole('dialog', { name: /^(Bâtisseur|Builder)$/ })
  const action = panel.getByRole('button', { name: /Démolir|Demolish/ })
  const confirm = panel.getByRole('button', { name: /^(Confirmer|Confirm)$/ })
  const goldBefore = page.getByRole('listitem', {
    name: /^(?:Gold|Or)\s*:\s*14[\s,.]*400$/i,
    includeHidden: true,
  })
  const goldAfter = page.getByRole('listitem', {
    name: /^(?:Gold|Or)\s*:\s*13[\s,.]*900$/i,
    includeHidden: true,
  })
  const status = panel.getByRole('status')
  await expect(confirm).toBeDisabled()
  await expect(goldBefore).toBeVisible()
  await expect(goldAfter).toHaveCount(0)
  await expect(
    panel.getByText(/(?:Démolition|Demolition)\s*:\s*500 (?:or|gold)/i),
  ).toBeVisible()
  await action.press('Enter')
  await expect(action).toHaveAttribute('aria-pressed', 'true')
  await expect(confirm).toBeEnabled()
  await expect.poll(() => boundary.commands).toEqual([])
  const confirmation = await capture()
  await confirm.press('Enter')
  await expect(status).toHaveText(/En attente du jeu|Waiting for the game/)
  await expect(confirm).toBeDisabled()
  await expect
    .poll(() => boundary.commands)
    .toEqual([[103, 116, 476, 0, 10, 0]])
  await expect(goldBefore).toBeVisible()
  const pending = await capture()
  boundary.acknowledge.resolve()
  await expect(goldAfter).toBeVisible()
  await expect(goldBefore).toHaveCount(0)
  await expect(action).toHaveCount(0)
  await expect(status).not.toHaveText(/En attente du jeu|Waiting for the game/)
  await expect(confirm).toBeDisabled()
  await expect(
    panel.getByText(
      /Reconstruction disponible|Reconstruction available|Recrute les fantômes|Recruit the ghosts/i,
    ),
  ).toBeVisible()
  return {
    'demolition-confirmation': confirmation,
    'demolition-pending': pending,
    'demolition-paid': await capture(),
  }
}
