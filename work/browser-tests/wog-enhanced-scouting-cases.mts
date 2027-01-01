import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import type {
  Discovery,
  ScoutingScenario,
} from './wog-scenario-cases.types.mts'

async function startNextDay({
  command,
  state,
  wait,
}: ScoutingScenario): Promise<void> {
  const day = (await state()).day + 1
  await command(orderCodes.endTurn)
  await wait(
    (next) => {
      if (goonkMobileState === undefined) {
        throw new Error('Missing goonkMobileState')
      }

      return (
        goonkMobileState.mode === 'map' &&
        goonkMobileState.turn &&
        goonkMobileState.day === next
      )
    },
    day,
    12000,
  )
}

async function scoutingWalk(
  context: ScoutingScenario,
  active: number,
  steps: number,
): Promise<Discovery | null> {
  const { boot, page, state, approachEnemy, wait } = context
  await boot({
    enabled: false,
    adventureFixture: 'enhanced-scouting',
    adventureSeed: 15,
    artifactLanguage: 'en',
    adventureChoices: [
      [0, 0],
      [68, active],
    ],
  })
  let direction = 1
  for (let step = 0; step < steps; step++) {
    const current = await state()
    if (current.movement < 140) await startNextDay(context)

    const previous = await state()
    await approachEnemy(direction)
    await wait(
      (movement) => {
        if (goonkMobileState === undefined) {
          throw new Error('Missing goonkMobileState')
        }

        return (
          goonkMobileState.mode === 'dialog' ||
          (goonkMobileState.mode === 'map' &&
            !goonkMobileState.heroMoving &&
            goonkMobileState.movement !== movement)
        )
      },
      previous.movement,
      12000,
    )
    const next = await state()
    if (next.mode === 'dialog') {
      const wording = (next.dialogPresentation?.lines ?? []).join(' ')
      if (!wording) {
        direction *= -1
        continue
      }

      if (
        /(spring|cache|willing to join|encourages|lucky charm|on the road|shortcut|lookout|group of creatures)/i.test(
          wording,
        )
      ) {
        if (/spring/i.test(wording))
          assert.equal(next.heroMana, previous.heroMana + 20)

        await page().close()

        return { steps: step + 1, wording }
      }

      assert.fail('Unexpected dialog on the scouting route: ' + wording)
    }

    direction *= -1
  }

  await page().close()

  return null
}

export async function testEnhancedScouting(
  context: ScoutingScenario,
): Promise<void> {
  const discovery = await scoutingWalk(context, 1, 160)
  assert(
    discovery,
    'The fixture must produce a discovery in the fixed set of steps',
  )
  assert.equal(await scoutingWalk(context, 0, discovery.steps), null)
  context.report.scenarios.push({ scouting: 'expert', discovery })
}
