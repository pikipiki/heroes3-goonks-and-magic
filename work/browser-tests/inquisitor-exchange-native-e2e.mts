import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'
import {
  currentSnapshot,
  engineBuildSchema,
  fetchJson,
  fixtureAssets,
  INQUISITOR,
  SCENARIO,
  selectedCases,
  waitForSnapshot,
} from './inquisitor-exchange-fixture.mts'
import {
  beginAdventure,
  chooseAction,
  openLobby,
  phrases,
  selectScenario,
  separateRouteAndMove,
  tapBesideHero,
} from './native-journey.mjs'
import {
  confirmExchange,
  experiencePublished,
  recordSettlement,
} from './inquisitor-exchange-native-check.mts'
import { serveWithMaps } from './native-map-overlay.mjs'
import { followPublishedState } from './native-published-state.mjs'
import { openSavedProfile } from './saved-profile.mjs'
import { silenceTestAudio } from './silent-audio.mjs'
import type {
  NativeEngine,
  NativeJourney,
  NativeSnapshot,
  RankCase,
  RankProof,
  RunConfig,
  SavedProfileSession,
} from './inquisitor-exchange-fixture.types.mts'

const DEFAULT_ORIGIN = 'http://127.0.0.1:8767'
const DEFAULT_OUTPUT = '/tmp/goonk-inquisitor-native'
const LANG_STORAGE = 'heroes-goonk.language'
const INSTALLATION_LIMIT = 240000
const COMBAT_LIMIT = 90000
const START_OF_COMBAT = 1
const TROOP_EXPERIENCE_OPTION = 1
const RULE_ENABLED = 1
const ATTACK_TILE = { right: 2, down: 0 }
const VIEWPORT = { width: 844, height: 390 }

function ableToFight(snapshot: NativeSnapshot): boolean {
  const available = snapshot.canAct === true || snapshot.canEndTactics === true

  return snapshot.mode === 'battle' && available
}

function combatStarted(snapshot: NativeSnapshot): boolean {
  const playing =
    snapshot.canAct === true && (snapshot.round ?? 0) >= START_OF_COMBAT

  return snapshot.mode === 'battle' && playing
}

function battleClosed(snapshot: NativeSnapshot): boolean {
  const onMap = snapshot.mode === 'map' && snapshot.heroMoving !== true

  const nextDialog =
    snapshot.mode === 'dialog' && snapshot.dialogKind !== 'battle-result'

  return onMap || nextDialog
}

async function trainArmy(
  journey: NativeJourney,
  sample: RankCase,
  trace: string[],
): Promise<void> {
  const { engine, page } = journey

  await separateRouteAndMove(journey)
  await tapBesideHero(journey, ATTACK_TILE)
  await waitForSnapshot(
    engine,
    ({ mode, hasPath }) => mode === 'map' && hasPath === true,
    'The hero plots a path to the training guard',
  )
  await chooseAction(journey, 'Move')

  const opening = await waitForSnapshot(
    engine,
    ableToFight,
    'The native battle opens with a playable first turn',
  )
  if (opening.canEndTactics) {
    await chooseAction(journey, '⚔ Fight')
  }

  await waitForSnapshot(engine, combatStarted, 'The native combat begins')
  const controls = page.getByRole('group', { name: 'Army controls' })

  await controls.getByRole('button', { name: 'Start auto combat' }).tap()

  const report = await waitForSnapshot(
    engine,
    ({ battleResult }) => battleResult?.won === true,
    'The engine publishes the training victory and losses',
  )

  console.log('Native training battle:', JSON.stringify(report.battleResult))
  const victory = page.getByRole('dialog', { name: 'Victory', exact: true })

  await victory
    .getByRole('button', { name: /Confirm$/u })
    .tap({ timeout: COMBAT_LIMIT })
  const closing = await waitForSnapshot(
    engine,
    (snapshot) => {
      if (snapshot.mode === 'map') {
        const stack = snapshot.armies?.[0]?.slots[0]

        recordSettlement(trace, 'after victory', stack)

        return battleClosed(snapshot) && experiencePublished(stack, sample)
      }

      return battleClosed(snapshot)
    },
    'The native results close with published stack experience or a game message',
  )

  if (closing.mode === 'dialog') {
    const message = page.getByRole('dialog', { name: 'Game message' })

    await message
      .getByRole('button', { name: /(?:Confirm|Close|OK)$/u })
      .first()
      .tap()
  }
}

async function enableTrainingExperience(journey: NativeJourney): Promise<void> {
  const { engine, page } = journey

  await page.getByRole('button', { name: 'Options WoG', exact: true }).tap()

  const rule = page.getByRole('radiogroup', { name: 'Troop experience' })

  await rule.getByRole('radio', { name: 'On', exact: true }).tap()
  await waitForSnapshot(
    engine,
    ({ wogOptions }) => wogOptions?.[TROOP_EXPERIENCE_OPTION] === RULE_ENABLED,
    'The native lobby acknowledges troop experience is enabled',
  )
}

async function openGame(
  journey: NativeJourney,
  origin: string,
  sample: RankCase,
): Promise<void> {
  const { engine, page } = journey

  await silenceTestAudio(page)
  await page.addInitScript(
    (storageKey) => localStorage.setItem(storageKey, 'en'),
    LANG_STORAGE,
  )

  const address = new URL('/?mobile=1', origin)

  await page.goto(address.toString())
  await waitForSnapshot(
    engine,
    ({ mode }) => mode === 'menu',
    'The installed game reaches its menu',
    INSTALLATION_LIMIT,
  )
  await openLobby(journey)
  await selectScenario(journey, SCENARIO)
  if (sample.rank > 0) {
    await enableTrainingExperience(journey)
  }

  await beginAdventure(journey)

  const initial = currentSnapshot(engine).armies?.[0]?.slots[0]

  assert.equal(initial?.key, INQUISITOR)
  assert.equal(initial?.experienceRank, 0)
}

async function runCase(
  sample: RankCase,
  config: RunConfig,
): Promise<RankProof> {
  const { origin, output, engineBuild } = config
  const assets = await fixtureAssets(origin, sample)
  const overlay = await serveWithMaps(origin, assets)

  try {
    const session: SavedProfileSession = await openSavedProfile(chromium, {
      viewport: VIEWPORT,
      hasTouch: true,
      proxy: { server: overlay.origin },
    })
    const page = await session.context.newPage()
    const errors: string[] = []
    const settlementTrace: string[] = []
    const engine: NativeEngine = await followPublishedState(page)
    const journey: NativeJourney = { page, engine, words: phrases.en }

    page.on('pageerror', (error) => errors.push(error.message))
    try {
      await openGame(journey, origin, sample)
      if (sample.rank > 0) {
        await trainArmy(journey, sample, settlementTrace)
      }

      const proof = await confirmExchange(journey, sample, settlementTrace)

      assert.deepEqual(errors, [])

      return proof
    } catch (error) {
      const latest: unknown = engine.current()
      const failure = String(error)
      const details = JSON.stringify(
        { engineBuild, sample, latest, errors, settlementTrace, failure },
        null,
        2,
      )

      await writeFile(resolve(output, `failure-r${sample.rank}.json`), details)
      throw error
    } finally {
      await session.close()
    }
  } finally {
    overlay.close()
  }
}

async function configure(): Promise<RunConfig> {
  const origin = process.env['GOONK_TEST_ORIGIN'] ?? DEFAULT_ORIGIN
  const output = process.env['REVIEW_OUTPUT'] ?? DEFAULT_OUTPUT
  const cases = selectedCases(process.env['INQUISITOR_CASES'])
  const manifest = await fetchJson(origin, '/engine-build.json')
  const engineBuild = engineBuildSchema.parse(manifest)
  const expected = process.env['GOONK_EXPECT_ENGINE_SHA']

  if (expected !== undefined) {
    assert.equal(engineBuild.sha256, expected)
  }

  return { origin, output, engineBuild, cases }
}

const config = await configure()
const report: RankProof[] = []

await mkdir(config.output, { recursive: true })
for (const sample of config.cases) {
  console.log(`Inquisitor exchange: native rank ${sample.rank}`)

  const proof = await runCase(sample, config)

  report.push(proof)

  const results = JSON.stringify(
    { engineBuild: config.engineBuild, report },
    null,
    2,
  )

  await writeFile(resolve(config.output, 'result.json'), results)
}
