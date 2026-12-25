import assert from 'node:assert/strict'
import {
  HERO,
  INQUISITOR,
  PARTNER,
  waitForSnapshot,
} from './inquisitor-exchange-fixture.mts'
import { chooseAction } from './native-journey.mjs'
import type {
  NativeJourney,
  NativeSnapshot,
  RankCase,
  RankProof,
  Stack,
} from './inquisitor-exchange-fixture.types.mts'

const SETTLEMENT_TRACE_LIMIT = 20
const EPSILON = 0.000001

function verifyStack(
  stack: Stack | null | undefined,
  sample: RankCase,
  owner: string,
): void {
  assert(stack, `${owner}: the Inquisitor occupies the first army slot`)
  assert.equal(stack.key, INQUISITOR)
  assert.equal(stack.experienceRank, sample.rank, `${owner}: actual stack rank`)
  assert.equal(
    stack.experiencePerUnit,
    sample.cap,
    `${owner}: actual XP per unit`,
  )

  const reduction = stack.physicalDamageReduction

  assert(reduction, `${owner}: the engine publishes physicalDamageReduction`)
  assert(
    Math.abs(reduction.melee - sample.reduction) < EPSILON,
    `${owner}: melee ${reduction.melee}%`,
  )
  assert(
    Math.abs(reduction.ranged - sample.reduction) < EPSILON,
    `${owner}: ranged ${reduction.ranged}%`,
  )
}

export function recordSettlement(
  trace: string[],
  phase: string,
  stack: Stack | null | undefined,
): void {
  const count = stack?.count
  const experience = stack?.experiencePerUnit
  const rank = stack?.experienceRank
  const key = stack?.key
  const entry = JSON.stringify({ phase, key, count, experience, rank })

  if (trace.at(-1) !== entry && trace.length < SETTLEMENT_TRACE_LIMIT) {
    trace.push(entry)
  }
}

export function experiencePublished(
  stack: Stack | null | undefined,
  sample: RankCase,
): boolean {
  const published = stack?.key === INQUISITOR && stack.experiencePerUnit > 0

  return sample.rank === 0 || published
}

function exchangeAvailable(snapshot: NativeSnapshot): boolean {
  const onMap = snapshot.mode === 'map' && snapshot.heroMoving !== true
  const nearby = snapshot.exchangePartners?.some(({ name }) => name === PARTNER)

  return onMap && nearby === true
}

export async function confirmExchange(
  journey: NativeJourney,
  sample: RankCase,
  trace: string[],
): Promise<RankProof> {
  const { engine, page } = journey
  const map = await waitForSnapshot(
    engine,
    (snapshot) => {
      if (!exchangeAvailable(snapshot)) {
        return false
      }

      const stack = snapshot.armies?.[0]?.slots[0]

      recordSettlement(trace, 'ready to exchange', stack)

      return experiencePublished(stack, sample)
    },
    'The map publishes the settled army and adjacent exchange partner',
  )
  const mapStack = map.armies?.[0]?.slots[0]

  verifyStack(mapStack, sample, 'Native map army')
  await chooseAction(journey, 'Exchange')
  const exchange = await waitForSnapshot(
    engine,
    ({ mode, heroExchange }) => {
      if (mode !== 'hero-exchange' || heroExchange?.heroes.length !== 2) {
        return false
      }

      const source = heroExchange.heroes.find(({ name }) => name === HERO)
      const stack = source?.army.slots[0]

      recordSettlement(trace, 'exchange', stack)

      return experiencePublished(stack, sample)
    },
    'The native exchange publishes the settled army',
  )

  await page
    .getByRole('dialog', { name: 'Hero exchange', exact: true })
    .waitFor()
  const source = exchange.heroExchange?.heroes.find(({ name }) => name === HERO)
  const target = exchange.heroExchange?.heroes.find(
    ({ name }) => name === PARTNER,
  )

  assert(source && target, 'Both real heroes are present in the exchange')
  verifyStack(source.army.slots[0], sample, 'Native exchange army')
  assert.equal(
    source.army.slots[0]?.count,
    mapStack?.count,
    'The same stack count reaches the exchange',
  )
  assert.equal(source.army.slots[1], null)
  assert.equal(target.army.slots[0]?.key, 'core:pikeman')
  assert.deepEqual(target.army.slots[0]?.physicalDamageReduction, {
    melee: 0,
    ranged: 0,
  })

  const { rank } = sample

  return { rank, source, target }
}
