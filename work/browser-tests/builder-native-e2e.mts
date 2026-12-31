import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { openLocalSite } from './local-site.mjs'
import { action, castle, startAdventure } from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'
import {
  phrases,
  separateRouteAndMove,
  tapBesideHero,
} from './native-journey.mjs'

import type {
  BuilderGame,
  BuilderState,
  WalkOffset,
} from './builder-native-e2e.types.mjs'

const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const landscape = { width: 844, height: 390 }
const seedOfBuilderWeek = 35
const gold = 6
const demolished = 'Blacksmith'
const settingsStart = 'settings.gameTweaks={'
const words = phrases.en
const changes = {
  goonkTown: {
    ...castle,
    options: {
      ...castle.options,
      buildings: {
        allOf: [...castle.options.buildings.allOf, 'core:marketplace'],
      },
    },
  },
  goonkHero: {
    x: 8,
    y: 9,
    options: {
      type: 'core:christian',
      army: [{ type: 'core:pikeman', amount: 20 }],
    },
  },
  goonkAdventure0: {
    type: 'tum-era:mysteriousCave',
    subtype: 'tum-era:mysteriousCave',
    x: 6,
    y: 10,
    template: { animation: 'tum-era/objects/zyzop2.def' },
  },
}

function drawBuilderWeek(published: string): string {
  assert(published.includes(settingsStart), 'The page writes engine settings')
  return published.replace(
    settingsStart,
    `settings.server={...settings.server,seed:${seedOfBuilderWeek}};${settingsStart}`,
  )
}

async function walk(game: BuilderGame, offset: WalkOffset): Promise<void> {
  const { page, reach, state } = game
  await tapBesideHero({ page, engine: { current: state }, words }, offset)
  await reach('The path', ({ hasPath }) => hasPath)
  await action(page, 'Move').tap()
}

async function confirmMessage(
  { page }: BuilderGame,
  text: string,
): Promise<void> {
  const message = page.getByRole('dialog', { name: 'Game message' })
  await message.getByText(text).waitFor()
  await message.getByRole('button', { name: /Confirm$/u }).tap()
}

async function becomeBuilder(game: BuilderGame): Promise<void> {
  await walk(game, { right: -1, down: 1 })
  await game.reach('The cave', ({ mode }) => mode === 'dialog')
  await confirmMessage(game, 'Become a Builder temporarily?').catch(
    (cause: unknown) => {
      const message = `Seed ${seedOfBuilderWeek} no longer draws the Builder`
      throw new Error(message, { cause })
    },
  )
  await confirmMessage(game, 'Temporary Builder specialty')
  await game.reach('The map', ({ mode }) => mode === 'map')
}

async function enterTown(game: BuilderGame): Promise<BuilderState> {
  await walk(game, { right: 2, down: -1 })
  return game.reach(
    'The town of the Builder',
    ({ mode, caveBuilder }) => mode === 'town' && caveBuilder?.available,
  )
}

async function demolish(
  game: BuilderGame,
  before: BuilderState,
): Promise<void> {
  const { page, reach } = game
  if (before.caveBuilder === undefined) {
    throw new Error('Missing Builder offer list')
  }

  const offer = before.caveBuilder.buildings.find(
    ({ name }) => name === demolished,
  )
  if (offer === undefined) {
    throw new Error('Missing Blacksmith offer')
  }

  await page.getByRole('button', { name: 'Builder', exact: true }).tap()
  const panel = page.getByRole('dialog', { name: 'Builder', exact: true })
  const confirm = panel.getByRole('button', { name: 'Confirm', exact: true })
  await expect(confirm).toBeDisabled()
  await panel
    .getByRole('button', { name: `Demolish ${demolished}`, exact: true })
    .tap()
  assert.deepEqual(game.state().caveBuilder, before.caveBuilder)
  await confirm.tap()
  const after = await reach('The demolition', ({ caveBuilder }) => {
    if (before.caveBuilder === undefined) {
      throw new Error('Missing Builder offer list')
    }

    return caveBuilder?.remaining === before.caveBuilder.remaining - 1
  })
  assert.deepEqual(
    after.resources,
    before.resources.map((amount, resource) =>
      resource === gold
        ? amount - offer.gold
        : amount + (offer.salvage[resource] ?? 0),
    ),
    'The engine charges the gold and returns the materials',
  )
  if (after.caveBuilder === undefined) {
    throw new Error('Missing Builder after demolition')
  }

  assert(!after.caveBuilder.buildings.some(({ name }) => name === demolished))
  await panel
    .getByRole('heading', { name: demolished })
    .waitFor({ state: 'hidden' })
}

const site = await openLocalSite({ origin, rewritePage: drawBuilderWeek })
try {
  for (const kind of ['chromium', 'webkit']) {
    const game: BuilderGame = await openNativeGame(kind, {
      viewport: landscape,
      changes,
      site: site.origin,
    })
    try {
      await startAdventure(game)
      await separateRouteAndMove({ page: game.page, words })
      await becomeBuilder(game)
      await demolish(game, await enterTown(game))
      game.finish()
      console.log(`PASS the Builder demolishes a building on ${kind}`)
    } finally {
      await game.close()
    }
  }
} finally {
  site.close()
}
