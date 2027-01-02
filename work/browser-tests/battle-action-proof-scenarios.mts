import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mts'

import type { Buffer } from 'node:buffer'
import type { Page } from 'playwright'
import type { SpellbookState } from '../../src/browser/engine/spellbook-schema.mts'
import type { BattleActionBridge } from './battle-action-proof-fixture.types.mts'

const moving = {
  id: 2,
  stackId: 12,
  name: 'Archer',
  count: 15,
  x: 102,
  y: 196,
  health: 10,
}
const following = {
  id: 0,
  stackId: 13,
  name: 'Pikeman',
  count: 10,
  x: 102,
  y: 280,
  health: 10,
}
const enemy = {
  id: 54,
  stackId: 21,
  name: 'Goblin',
  count: 8,
  x: 718,
  y: 366,
  health: 5,
  enemy: true,
}
const base = {
  mode: 'battle',
  heroId: 34,
  heroName: 'Sylvia',
  heroMana: 30,
  round: 1,
  turn: true,
  battleReady: true,
  canAct: true,
  manualControl: true,
  heroHasSpellbook: true,
  heroCanCast: true,
  activeStack: moving.stackId,
  activeUnit: moving,
  battleUnits: [moving, following, enemy],
  battleCells: [],
}
export const destination = {
  hex: 55,
  x: 190,
  y: 196,
  reachable: true,
  actionLabel: 'Move',
}
export const spell = {
  id: 10,
  name: 'Quicksand',
  cost: 8,
  level: 2,
  target: 'none',
  enabled: true,
  description: 'Places obstacles on the battlefield.',
}
const targeted = {
  id: 15,
  name: 'Magic Arrow',
  cost: 5,
  level: 1,
  target: 'enemy',
  enabled: true,
  description: 'Deals damage to an enemy creature.',
}

export function snapshots(kind: string, locale?: string): object
export function snapshots(kind: string): object {
  if (kind === 'spell-confirmation')
    return {
      initial: {
        ...base,
        mode: 'spellbook',
        spellbook: {
          readOnly: false,
          mana: base.heroMana,
          manaLimit: base.heroMana,
          combatSpells: true,
          scrollable: true,
          page: 0,
          pages: 1,
          school: -1,
          inCombat: true,
          spells: [targeted, spell],
        } satisfies SpellbookState,
      },
      received: {
        ...base,
        heroMana: base.heroMana - spell.cost,
        heroCanCast: false,
        spellTargeting: false,
      },
    }
  return {
    initial: { ...base, battleCells: [destination] },
    received: {
      ...base,
      activeStack: following.stackId,
      activeUnit: following,
      battleUnits: [
        { ...moving, x: destination.x, y: destination.y },
        following,
        enemy,
      ],
    },
  }
}

async function spellConfirmation(
  page: Page,
  _locale: string,
  bridge: BattleActionBridge,
  capture: () => Promise<Buffer>,
): Promise<Record<string, Buffer>> {
  const panel = page.getByRole('dialog', {
    name: /^(?:spellbook|livre de sorts|grimoire)$/i,
  })
  const cast = panel.getByRole('button', {
    name: /^(?:cast spell|lancer le sort) · 8 mana$/i,
  })
  await expect(panel).toBeVisible()
  const untargeted = panel.getByRole('button', {
    name: /(?:quicksand|sables mouvants) 8 mana/i,
  })
  await untargeted.tap()
  await expect(untargeted).toHaveAttribute('aria-pressed', 'true')
  await expect(cast).toBeEnabled()
  assert.deepEqual(bridge.calls, [])
  const selected = await capture()
  await cast.tap()
  await expect.poll(() => bridge.calls).toEqual([[49, 10, 0, 0, 0, 0]])
  await expect(panel).toBeVisible()
  bridge.acknowledge()
  await expect(panel).toHaveCount(0)
  const defender = page
    .getByRole('navigation', { name: /actions du jeu|game actions/i })
    .getByRole('button', { name: /defend|défendre/i })
  await expect(defender).toBeEnabled()
  await expect
    .poll(() => bridge.receipts)
    .toEqual([
      {
        heroMana: 22,
        spellTargeting: false,
        activeStack: 12,
        round: 1,
        moved: { x: 102, y: 196 },
      },
    ])
  assert.deepEqual(bridge.pointers, [])
  assert.deepEqual(bridge.calls, [[49, 10, 0, 0, 0, 0]])
  return { selected, cast: await capture() }
}

async function actionView(
  page: Page,
  locale: string,
  bridge: BattleActionBridge,
  capture: () => Promise<Buffer>,
): Promise<Record<string, Buffer>> {
  const action = page
    .getByRole('region', {
      name: /strategic battle view|vue stratégique du combat/i,
    })
    .getByRole('group', { name: /action view|action screen|écran d’action/i })
  const orders = page.getByRole('navigation', {
    name: /actions du jeu|game actions/i,
  })
  const move = orders.getByRole('button', {
    name: /^(?:move|déplacer|marcher)$/i,
  })
  const next = page.getByRole('heading', {
    name: locale === 'fr' ? 'Lancier' : 'Pikeman',
    exact: true,
  })
  await expect(action).toBeVisible()
  await expect(move).toBeDisabled()
  await expect(next).toBeHidden()
  const idle = await action.screenshot({ animations: 'disabled' })
  const bounds = await action.boundingBox()
  assert(bounds)
  const ratio = Math.min(bounds.width / 800, bounds.height / 555)
  const offsetX = (bounds.width - 800 * ratio) / 2
  const offsetY = (bounds.height - 555 * ratio) / 2
  await action.tap({
    position: {
      x: offsetX + destination.x * ratio,
      y: offsetY + destination.y * ratio,
    },
  })
  await expect.poll(() => bridge.pointers).toEqual([[190, 196, 0]])
  await expect(move).toBeEnabled()
  assert.deepEqual(bridge.calls, [])
  await expect
    .poll(
      async () =>
        compareStorybookPixels(
          idle,
          await action.screenshot({ animations: 'disabled' }),
        ).changedPixels,
    )
    .toBeGreaterThan(32)
  const prepared = await capture()
  await move.tap()
  await expect.poll(() => bridge.calls).toEqual([[14, 4, 55, 0, 0, 0]])
  await expect(next).toBeHidden()
  bridge.acknowledge()
  await expect(next).toBeVisible()
  await expect(move).toBeDisabled()
  await expect
    .poll(() => bridge.receipts)
    .toEqual([
      {
        heroMana: 30,
        spellTargeting: false,
        activeStack: 13,
        round: 1,
        moved: { x: 190, y: 196 },
      },
    ])
  assert.deepEqual(bridge.pointers, [[190, 196, 0]])
  assert.deepEqual(bridge.calls, [[14, 4, 55, 0, 0, 0]])
  return { prepared, moved: await capture() }
}

const cases = {
  'spell-confirmation': spellConfirmation,
  'action-view': actionView,
}
export async function playCase(
  kind: keyof typeof cases,
  page: Page,
  locale: string,
  bridge: BattleActionBridge,
  capture: () => Promise<Buffer>,
): Promise<Record<string, Buffer>> {
  return cases[kind](page, locale, bridge, capture)
}
