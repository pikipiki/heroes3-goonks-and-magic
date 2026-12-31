import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

import { checkVirtualTypescript } from './plan-mechanical-typescript.mts'

const VALID_REPORT = fileURLToPath(
  new URL('./valid-report.mts', import.meta.url),
)
const INVALID_REPORT = fileURLToPath(
  new URL('./invalid-report.mts', import.meta.url),
)
const IMPORTS = [
  "import reports from 'istanbul-reports'",
  "import libReport from 'istanbul-lib-report'",
  "import libCoverage from 'istanbul-lib-coverage'",
]
const VALID = [
  ...IMPORTS,
  'const coverageMap=libCoverage.createCoverageMap()',
  "const context=libReport.createContext({dir:'report',coverageMap})",
  "reports.create('json-summary').execute(context)",
].join('\n')
const INVALID = [
  ...IMPORTS,
  'libReport.createContext({dir:42})',
  "reports.create('unknown-report')",
].join('\n')

test('checks the Istanbul output path and report name during migration', () => {
  const diagnostics = checkVirtualTypescript(
    new Map([
      [VALID_REPORT, VALID],
      [INVALID_REPORT, INVALID],
    ]),
  )

  expect([...diagnostics.keys()]).toEqual([INVALID_REPORT])
  expect(diagnostics.get(INVALID_REPORT)).toEqual([
    expect.stringMatching(/TS2322.*number.*string/u),
    expect.stringMatching(/TS2345.*unknown-report/u),
  ])
})
