import test from 'node:test'
import { assertNativeSourceBindings } from './fixtures/era-gameplay/assert-native-source-bindings.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
interface MithrilSourceFragment {
  readonly text: string
  readonly sha256: string
}
interface MithrilScenario {
  readonly display: unknown
  readonly enhancements: unknown
  readonly replacement: unknown
  readonly expectedDisplay: boolean
  readonly liveSource149: boolean
  readonly frozenAfterChangedGlobalDefault: boolean
  readonly sourceOptionsBeforeAndAfterReload: boolean
  readonly readOnly: boolean
  readonly saveVersion: number
  readonly classic: boolean
  readonly language: string
  readonly viewport: { readonly width: number }
  readonly input: string
}
interface MithrilReport {
  readonly passed: boolean
  readonly errors: readonly unknown[]
  readonly engineSha256: string
  readonly scenarios: readonly [MithrilScenario, ...MithrilScenario[]]
}
interface MithrilReports {
  readonly touchLandscape: MithrilReport
  readonly touchPortrait: MithrilReport
  readonly desktopMouse: MithrilReport
  readonly classicFrench: MithrilReport
  readonly classicEnglish: MithrilReport
  readonly [key: string]: MithrilReport
}
interface MithrilUiCase {
  readonly geometry: {
    readonly w: number
    readonly h: number
    readonly radius: string
  }
}
interface MithrilUiReport {
  readonly passed: boolean
  readonly cases: readonly MithrilUiCase[]
}
interface MithrilUi {
  readonly radio: MithrilUiReport
  readonly information: MithrilUiReport
}
interface MithrilRegression {
  readonly passed: boolean
  readonly errors: readonly unknown[]
  readonly engineSha256: string
}
interface MithrilArchiveFile {
  readonly identical: boolean
}
interface MithrilValidation {
  readonly sourceBindings: Readonly<Record<string, string>>
  readonly upstreamReference: {
    readonly sourceFragments: readonly MithrilSourceFragment[]
  }
  readonly nativeBuild: { readonly exitCode: number }
  readonly linuxSanitizers: { readonly exitCode: number }
  readonly serialization: {
    readonly saveVersion: number
    readonly choiceCount: number
  }
  readonly sourceAudit: {
    readonly trackedFilesChecked: number
    readonly mismatches: readonly unknown[]
  }
  readonly engineSha256: string
  readonly reports: MithrilReports
  readonly ui: MithrilUi
  readonly nativeRegressions: Readonly<Record<string, MithrilRegression>>
  readonly archive: { readonly runtimeFiles: readonly MithrilArchiveFile[] }
  readonly [key: string]: unknown
}
declare const JSON: {
  parse<T>(text: string | Uint8Array): T
}
test('source149 captures the sequential source36/149/170/171 initialization', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'goonk-mithril-display-'))
  try {
    const bin = path.join(dir, 'test')
    execFileSync(process.env.CXX || 'c++', [
      '-std=c++17',
      '-Wall',
      '-Wextra',
      '-Werror',
      '-pedantic',
      '-fsanitize=undefined',
      'tests/native/EraMithrilDisplayRules.test.cpp',
      '-o',
      bin,
    ])
    execFileSync(bin)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
test('native Mithril information is frozen, read-only, localized and available with touch or mouse', () => {
  const p: MithrilValidation = JSON.parse<MithrilValidation>(
    fs.readFileSync(
      'scripts/era-bridge/gameplay/mithril-display-native-validation.json',
    ),
  )
  const sha: (b: string) => string = (b) =>
    createHash('sha256').update(b).digest('hex')
  for (const flag of ['activation', 'completeRules', 'profilesAdmitted'])
    assert.equal(p[flag], false)
  assertNativeSourceBindings(p.sourceBindings)
  for (const f of p.upstreamReference.sourceFragments)
    assert.equal(sha(f.text), f.sha256)
  assert.equal(p.nativeBuild.exitCode, 0)
  assert.equal(p.linuxSanitizers.exitCode, 0)
  assert.equal(p.serialization.saveVersion, 925)
  assert.equal(p.serialization.choiceCount, 22)
  assert.equal(p.sourceAudit.trackedFilesChecked, 3009)
  assert.deepEqual(p.sourceAudit.mismatches, [])
  for (const r of Object.values(p.reports)) {
    assert(r.passed)
    assert.deepEqual(r.errors, [])
    assert.equal(r.engineSha256, p.engineSha256)
    for (const s of r.scenarios) {
      assert.equal(s.expectedDisplay, !!(s.display || s.enhancements))
      assert.equal(
        s.liveSource149,
        !!(s.display || s.enhancements || s.replacement),
      )
      assert(
        s.frozenAfterChangedGlobalDefault &&
          s.sourceOptionsBeforeAndAfterReload &&
          s.readOnly,
      )
      assert.equal(s.saveVersion, 925)
    }
  }
  assert.equal(p.reports.touchLandscape.scenarios.length, 6)
  assert.equal(p.reports.touchPortrait.scenarios[0].viewport.width, 390)
  assert.equal(p.reports.desktopMouse.scenarios[0].input, 'mouse')
  assert(
    p.reports.classicFrench.scenarios.every(
      (s) => s.classic && s.language === 'fr',
    ),
  )
  assert(
    p.reports.classicEnglish.scenarios.every(
      (s) => s.classic && s.language === 'en',
    ),
  )
  for (const key of ['radio', 'information'] satisfies readonly (
    'radio' | 'information'
  )[]) {
    assert(p.ui[key].passed)
    assert.equal(p.ui[key].cases.length, 16)
    for (const c of p.ui[key].cases)
      assert(
        c.geometry.w >= 48 && c.geometry.h >= 48 && c.geometry.radius === '0px',
      )
  }
  for (const r of Object.values(p.nativeRegressions)) {
    assert(r.passed)
    assert.deepEqual(r.errors, [])
    assert.equal(r.engineSha256, p.engineSha256)
  }
  assert.equal(p.archive.runtimeFiles.length, 10)
  assert(p.archive.runtimeFiles.every((r) => r.identical))
})
