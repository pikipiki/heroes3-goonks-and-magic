import test from 'node:test'
import { assertNativeSourceBindings } from './fixtures/era-gameplay/assert-native-source-bindings.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import type { Buffer } from 'node:buffer'

interface EraReferenceFinding {
  id: string
  patchLoop: { entries: number }
}
interface EraReferenceData {
  originalEraRuntimeValidated: boolean
  contract: { resource7: string }
  reports: [{ sha256: string }, { sha256: string }]
  amethystFindings: {
    find(
      predicate: (value: EraReferenceFinding) => boolean,
    ): EraReferenceFinding
  }
  nativeWitness: {
    nativeMithrilCost: number
    fightValues: Array<{ signed32: number }>
  }
}
interface MatrixScenarioRow {
  sourceC7: number
  signedFightValue: number
  sourceF: number
  independentNativeFightValue: number
  independentNativeMithrilCost: number
  sourceResourceCosts: number[]
  pendingNativeSaveReload: boolean
  completedNativeSaveReload: boolean
  saveVersion: number
}
interface ViewportScenario {
  viewport: { width: number }
  input: string
}
interface ReportBase {
  passed: boolean
  errors: unknown[]
  engineSha256: string
}
interface MatrixReport extends ReportBase {
  scenarios: [MatrixScenarioRow, ...MatrixScenarioRow[]]
}
interface PortraitReport extends ReportBase {
  scenarios: [ViewportScenario, ...ViewportScenario[]]
}
interface DesktopReport extends ReportBase {
  scenarios: [ViewportScenario, ...ViewportScenario[]]
}
type Reports = {
  matrix: MatrixReport
  portrait: PortraitReport
  desktop: DesktopReport
}
interface HistoricalNativeControl {
  scenarios: [
    {
      sourceC7: number
      independentNativeFightValue: number
    },
    ...Array<{
      sourceC7: number
      independentNativeFightValue: number
    }>,
  ]
  engineSha256: string
}
interface LegacyConsumerScenario {
  legacyInput: number
  legacyStoredQueryPreserved: boolean
  sourceC7: number
  saveVersion: number
}
interface LegacyConsumer {
  scenarios: [LegacyConsumerScenario, ...LegacyConsumerScenario[]]
}
interface OldReaderScenario {
  futureVersion: number
  readerVersion: number
  rejectedBeforeScriptExecution: boolean
}
interface OldReaderControl {
  scenarios: [OldReaderScenario, ...OldReaderScenario[]]
}
interface RegressionReport {
  passed: boolean
  engineSha256: string
}
interface Serialization {
  choiceCount: number
  newSerializedCppFields: boolean
}
interface Archive {
  runtimeFiles: Array<{ equal: boolean }>
}
interface ExitCode {
  exitCode: number
}
interface SourceAudit {
  mismatches: unknown[]
}
interface EraValidationData {
  [key: string]: unknown
  activation: boolean
  completeRules: boolean
  profilesAdmitted: boolean
  sourceBindings: Readonly<Record<string, string>>
  nativeBuild: ExitCode
  linuxSanitizers: ExitCode
  sourceAudit: SourceAudit
  reports: Reports
  engineSha256: string
  historicalNativeControl: HistoricalNativeControl
  legacyConsumer: LegacyConsumer
  oldReaderControl: OldReaderControl
  regressions: Record<string, RegressionReport>
  serialization: Serialization
  archive: Archive
}
declare const JSON: {
  parse<T>(text: Buffer): T
}
const read: <F extends string>(
  file: F,
) => F extends 'tests/fixtures/era-gameplay/creature-cost-alias-reference.json'
  ? EraReferenceData
  : EraValidationData = <F extends string>(
  file: F,
): F extends 'tests/fixtures/era-gameplay/creature-cost-alias-reference.json'
  ? EraReferenceData
  : EraValidationData =>
  JSON.parse<
    F extends 'tests/fixtures/era-gameplay/creature-cost-alias-reference.json'
      ? EraReferenceData
      : EraValidationData
  >(fs.readFileSync(file))

test('Original MA:C7 aliases signed FightValue through the identified expanded roster relocation', () => {
  const r = read(
    'tests/fixtures/era-gameplay/creature-cost-alias-reference.json',
  )
  assert.equal(r.originalEraRuntimeValidated, false)
  assert.match(r.contract.resource7, /MA:F FightValue/)
  assert.equal(
    r.reports[0].sha256,
    'a7508fc8672281eb2e821b3ed685e8443b743249f58dd2d119d6ab633e6f6092',
  )
  assert.equal(
    r.reports[1].sha256,
    'ee2e044b15ecd2e3f62cad6e36743f32db57ae0ab9385a126d97558e54886d83',
  )
  const relocation = r.amethystFindings.find(
    (f) => f.id === 'static-amethyst-C7-F-alias',
  )
  assert.equal(relocation.patchLoop.entries, 154)
  assert.equal(r.nativeWitness.nativeMithrilCost, 37)
  assert.deepEqual(
    r.nativeWitness.fightValues.map((v) => v.signed32),
    [0, 123456, -2147483648, -1],
  )
})
test('Native C7/F reads preserve signed words, independent Mithril costs and continuation compatibility', () => {
  const p = read(
    'scripts/era-bridge/gameplay/creature-cost-alias-native-validation.json',
  )
  for (const key of ['activation', 'completeRules', 'profilesAdmitted'])
    assert.equal(p[key], false)
  assertNativeSourceBindings(p.sourceBindings)
  assert.equal(p.nativeBuild.exitCode, 0)
  assert.equal(p.linuxSanitizers.exitCode, 0)
  assert.deepEqual(p.sourceAudit.mismatches, [])
  const rows = p.reports.matrix.scenarios
  assert.equal(rows.length, 4)
  for (const row of rows) {
    assert.equal(row.sourceC7, row.signedFightValue)
    assert.equal(row.sourceF, row.signedFightValue)
    assert.equal(row.independentNativeFightValue, row.signedFightValue)
    assert.equal(row.independentNativeMithrilCost, 37)
    assert.deepEqual(row.sourceResourceCosts, [1, 2, 3, 4, 5, 6, 127])
    assert(row.pendingNativeSaveReload && row.completedNativeSaveReload)
    assert.equal(row.saveVersion, 932)
  }
  for (const report of Object.values<ReportBase>(p.reports)) {
    assert(report.passed)
    assert.deepEqual(report.errors, [])
    assert.equal(report.engineSha256, p.engineSha256)
  }
  assert.equal(p.reports.portrait.scenarios[0].viewport.width, 390)
  assert.equal(p.reports.portrait.scenarios[0].input, 'touch')
  assert.equal(p.reports.desktop.scenarios[0].viewport.width, 1440)
  assert.equal(p.reports.desktop.scenarios[0].input, 'mouse')
  const old = p.historicalNativeControl
  assert.equal(old.scenarios[0].sourceC7, 37)
  assert.equal(old.scenarios[0].independentNativeFightValue, 123456)
  assert.notEqual(old.engineSha256, p.engineSha256)
  const legacy = p.legacyConsumer.scenarios[0]
  assert.equal(legacy.legacyInput, 931)
  assert(legacy.legacyStoredQueryPreserved)
  assert.equal(legacy.sourceC7, 123456)
  assert.equal(legacy.saveVersion, 932)
  const reject = p.oldReaderControl.scenarios[0]
  assert.equal(reject.futureVersion, 932)
  assert.equal(reject.readerVersion, 931)
  assert(reject.rejectedBeforeScriptExecution)
  for (const report of Object.values<RegressionReport>(p.regressions)) {
    assert(report.passed)
    assert.equal(report.engineSha256, p.engineSha256)
  }
  assert.equal(p.serialization.choiceCount, 25)
  assert.equal(p.serialization.newSerializedCppFields, false)
  assert.equal(p.archive.runtimeFiles.length, 10)
  assert(p.archive.runtimeFiles.every((row) => row.equal))
})
