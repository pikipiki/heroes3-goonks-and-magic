import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { assertNativeSourceBindings } from './fixtures/era-gameplay/assert-native-source-bindings.mjs'
import type { Buffer } from 'node:buffer'
interface Unit {
  key: string
  count: number
}
interface Job {
  gold: number
}
interface DateEntry {
  day: number
}
interface Reward {
  flag875: boolean
  dates: readonly unknown[]
  jobs: readonly [Job, ...Job[]]
}
interface Completed {
  flag875: boolean
  dates: readonly [DateEntry, ...DateEntry[]]
  sequence: number
}
interface Encounter {
  warning: { flag875: boolean }
  reward: Reward
  completed: Completed
  cooldownVisits: readonly unknown[]
  cooldown: { sequence: number }
  units: readonly Unit[]
}
interface WaterEncounter {
  units: readonly Unit[]
  reward?: Reward
}
interface Day {
  jobs: readonly unknown[]
}
interface DayList extends ReadonlyArray<Day> {
  at(index: number): Day
}
interface BaseReport {
  passed: boolean
  engineSha256: string
  errors: readonly unknown[]
}
interface LandScenario {
  encounter: Encounter
}
interface WaterScenario {
  encounter: WaterEncounter
}
interface DefeatScenario {
  encounter: Encounter
}
interface OptionOffScenario {
  encounter: null
}
interface OldLoadScenario {
  active: boolean
}
interface AiScenario {
  ai: boolean
  witness: { creature: number; count: number }
  days: DayList
}
interface HistoricalScenario {
  saveVersion: number
}
interface ReaderScenario {
  readerVersion: number
  futureVersion: number
}
interface LandReport extends BaseReport {
  scenarios: readonly [LandScenario, ...LandScenario[]]
}
interface WaterReport extends BaseReport {
  scenarios: readonly [WaterScenario, ...WaterScenario[]]
}
interface DefeatReport extends BaseReport {
  scenarios: readonly [DefeatScenario, ...DefeatScenario[]]
}
interface OptionOffReport extends BaseReport {
  scenarios: readonly [OptionOffScenario, ...OptionOffScenario[]]
}
interface OldLoadReport extends BaseReport {
  scenarios: readonly [OldLoadScenario, ...OldLoadScenario[]]
}
interface AiReport extends BaseReport {
  scenarios: readonly [AiScenario, ...AiScenario[]]
}
interface Reports {
  'land-cooldown': LandReport
  'water-seed2': WaterReport
  'defeat-first': DefeatReport
  'option-off': OptionOffReport
  'old939-load': OldLoadReport
  'ai-witness3': AiReport
  [key: string]: BaseReport
}
interface JsonData {
  activation: boolean
  completeRules: boolean
  profilesAdmitted: boolean
  originalRuntimeObserved: boolean
  sourceBindings: Readonly<Record<string, string>>
  nativeBuild: { exitCode: number }
  sourceAudit: { trackedFilesChecked: number; mismatches: readonly unknown[] }
  serialization: {
    saveVersion: number
    previousSaveVersion: number
    choiceCount: number
    optionIndex: number
  }
  reports: Reports
  engineSha256: string
  aiPacketWitness: {
    creationAndReleasePackets: number
    goldPackets: number
  }
  historicalControl: {
    scenarios: readonly [HistoricalScenario, ...HistoricalScenario[]]
  }
  oldReaderControl: {
    scenarios: readonly [ReaderScenario, ...ReaderScenario[]]
  }
  regressionScenarioCount: number
  ui: {
    stability: { caseCount: number }
    radio: { passed: boolean }
  }
  archive: { runtimeFiles: readonly unknown[] }
  source77ImplementedCodes: readonly number[]
}
interface JsonParser {
  parse(text: string | Buffer): JsonData
}
declare const JSON: JsonParser
const read: (n: string) => JsonData = (n: string): JsonData =>
  JSON.parse(fs.readFileSync(n))
test('native source127 preserves warning, reward, daily limit and old saves', () => {
  const p = read(
    'scripts/era-bridge/gameplay/map-rogue-ambush-native-validation.json',
  )
  assert(p.activation)
  assert.equal(p.completeRules, false)
  assert.equal(p.profilesAdmitted, false)
  assert.equal(p.originalRuntimeObserved, false)
  assertNativeSourceBindings(p.sourceBindings)
  assert.equal(p.nativeBuild.exitCode, 0)
  assert.equal(p.sourceAudit.trackedFilesChecked, 3043)
  assert.deepEqual(p.sourceAudit.mismatches, [])
  assert.equal(p.serialization.saveVersion, 940)
  assert.equal(p.serialization.previousSaveVersion, 939)
  assert.equal(p.serialization.choiceCount, 32)
  assert.equal(p.serialization.optionIndex, 31)
  for (const r of Object.values(p.reports)) {
    assert(r.passed)
    assert.equal(r.engineSha256, p.engineSha256)
    assert.deepEqual(r.errors, [])
  }
  const land = p.reports['land-cooldown'].scenarios[0].encounter
  assert.equal(land.warning.flag875, false)
  assert.equal(land.reward.flag875, true)
  assert.deepEqual(land.reward.dates, [])
  assert.equal(land.reward.jobs[0].gold, 500)
  assert.equal(land.completed.flag875, false)
  assert.equal(land.completed.dates[0].day, 1)
  assert.equal(land.cooldownVisits.length, 3)
  assert.equal(land.cooldown.sequence, land.completed.sequence)
  const water = p.reports['water-seed2'].scenarios[0].encounter
  assert(water.units.some((u) => u.key === 'core:iceElemental'))
  assert.equal(
    water.units.reduce((sum, u) => sum + u.count, 0),
    20,
  )
  assert(!water.reward)
  assert.equal(
    p.reports['defeat-first'].scenarios[0].encounter.completed.flag875,
    true,
  )
  assert.equal(p.reports['option-off'].scenarios[0].encounter, null)
  assert.equal(p.reports['old939-load'].scenarios[0].active, false)
  const ai = p.reports['ai-witness3'].scenarios[0]
  assert(ai.ai)
  assert.deepEqual(ai.witness, { creature: 0, count: 20 })
  assert.equal(ai.days.at(-1).jobs.length, 0)
  assert.equal(p.aiPacketWitness.creationAndReleasePackets, 2)
  assert.equal(p.aiPacketWitness.goldPackets, 1)
  assert.equal(p.historicalControl.scenarios[0].saveVersion, 939)
  assert.equal(p.oldReaderControl.scenarios[0].readerVersion, 939)
  assert.equal(p.oldReaderControl.scenarios[0].futureVersion, 940)
  assert.equal(p.regressionScenarioCount, 57)
  assert.equal(p.ui.stability.caseCount, 48)
  assert(p.ui.radio.passed)
  assert.equal(p.archive.runtimeFiles.length, 10)
  const rules = read('scripts/era-bridge/gameplay/map-rules.json')
  assert(rules.source77ImplementedCodes.includes(127))
  assert(!rules.source77ImplementedCodes.includes(118))
  assert.equal(rules.source77ImplementedCodes.length, 20)
  assert.equal(rules.completeRules, false)
})
