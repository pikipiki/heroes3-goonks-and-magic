import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { tablet, useLocalHost } from './hosted-match-steps.mts'
import { openLocalMatchHost } from './local-match-host.mjs'
import { openLocalSite } from './local-site.mts'
import { startAdventure } from './native-battle-steps.mjs'
import { mapName, openNativeGame } from './native-game.mjs'
import { openNativeMatchServer } from './native-match-server.mjs'
import {
  buildServicesMap,
  place,
  placeHero,
  troops,
} from './native-services-map.mts'

import type { Locator } from 'playwright-core'
import type { HostedScenarioEngine } from './hosted-match-steps.types.mts'
import type {
  QuickGame,
  QuickSession,
  QuickState,
} from './quick-battle-steps.types.mts'

const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const scenario = 'MAPS/quick-battles'
const savedTweaks = 'settings.gameTweaks={'

const peasants = (column: number) =>
  place('monster', 'core:peasant', [column, 9], {
    amount: 1,
    character: 'savage',
    neverFlees: true,
  })

const quickBattleMap = (name: string) =>
  buildServicesMap(
    name,
    [
      placeHero('christian', [7, 9], { army: troops(['blackDragon', 5]) }),
      ...[12, 15, 18].map(peasants),
    ],
    [],
    { red: 'PlayerOrAI', blue: 'PlayerOrAI' },
  )

function useQuickCombat(page: string): string {
  assert(page.includes(savedTweaks), 'The page writes the engine settings')

  return page.replace(
    savedTweaks,
    `settings.adventure={...settings.adventure,quickCombat:true};${savedTweaks}`,
  )
}

export const isResult = ({ dialogKind }: QuickState): boolean =>
  dialogKind === 'battle-result'

export const result = ({ page }: QuickGame): Locator =>
  page.getByRole('dialog', { name: 'Victory' })

export const onMap = ({
  mode,
  turn,
  heroMoving,
  onlineGame,
  autosaveAllowed,
}: QuickState): boolean | undefined =>
  mode === 'map' && turn && !heroMoving && (onlineGame || autosaveAllowed)

export async function fightQuickly(game: QuickGame): Promise<void> {
  await game.reach('A quiet map', onMap)
  await game.command(orderCodes.useCheat, 3)
  await game.command(orderCodes.centerOnHero)
  await game.settle()
  await game.prepare({ pointer: [433, 281, 4] })
  await game.reach('The path', ({ hasPath }) => hasPath)
  await game.command(orderCodes.moveHero)
  await game.reach('The result', isResult)
  await result(game).waitFor()
}

export async function startLocalGame(game: QuickGame): Promise<void> {
  await game.page.getByRole('button', { name: 'New adventure' }).waitFor()
  await game.prepare({ file: quickBattleMap(mapName).toString('base64') })
  await startAdventure(game)
  assert.equal(game.state().onlineGame, false, 'The adventure is local')
}

export async function openQuickBattles(kind: string): Promise<QuickSession> {
  const engine: HostedScenarioEngine = openNativeMatchServer(
    process.env.GOONK_MATCH_SERVER,
  )
  writeFileSync(
    path.join(engine.game, 'Maps/quick-battles.vmap'),
    quickBattleMap('Quick battles'),
  )
  const host = openLocalMatchHost({
    ...engine,
    scenarios: async (players: string | number | null) =>
      (await engine.scenarios(players)).filter(
        (entry) => entry.id === scenario,
      ),
  })
  const site = await openLocalSite({
    origin,
    service: host.service,
    rewritePage: useQuickCombat,
  })

  const release = async (): Promise<void> => {
    site.close()
    await host.close()
    engine.remove()
  }

  try {
    const game = await openNativeGame(kind, {
      viewport: tablet,
      changes: {},
      site: site.origin,
      prepare: useLocalHost(host),
    })

    const close = async (): Promise<void> => {
      await game.close()
      await release()
    }

    return { game, host, close }
  } catch (error) {
    await release()
    throw error
  }
}
