import { z } from 'zod'

const COUNT = z.number().int().nonnegative()
const PROOF = z.object({
  run: z.string(),
  revision: z.string(),
  source_sha256: z.string(),
  raw_sha256: z.string(),
})
const FRAGMENT = z.object({
  startOffset: COUNT,
  endOffset: COUNT,
  count: COUNT,
})
const SCRIPT = z.object({
  scriptId: z.string(),
  url: z.string(),
  functions: z.array(
    z.object({
      functionName: z.string(),
      isBlockCoverage: z.boolean(),
      ranges: z.tuple([FRAGMENT], FRAGMENT),
    }),
  ),
})
const SCRIPTS = z.array(SCRIPT)
const BROWSER = z.array(SCRIPT.extend({ source: z.string() }))
const POINT = z.object({ line: COUNT, column: COUNT.nullable() })
const RANGE = z.object({ start: POINT, end: POINT })
const BRANCH_ARM = z.union([
  RANGE,
  z.object({ start: z.strictObject({}), end: z.strictObject({}) }),
])
const FILE = z.object({
  path: z.string(),
  statementMap: z.record(z.string(), RANGE),
  fnMap: z.record(
    z.string(),
    z.object({ name: z.string(), decl: RANGE, loc: RANGE, line: COUNT }),
  ),
  branchMap: z.record(
    z.string(),
    z.object({
      loc: RANGE,
      type: z.string(),
      locations: z.array(BRANCH_ARM),
      line: COUNT,
    }),
  ),
  s: z.record(z.string(), COUNT),
  f: z.record(z.string(), COUNT),
  b: z.record(z.string(), z.array(COUNT)),
})
const REPORT = z.record(z.string(), FILE)

export type SerializedReport = z.infer<typeof REPORT>

function jsonValue(bytes: Buffer | string): unknown {
  return JSON.parse(bytes.toString())
}

export function readProof(contents: string): z.infer<typeof PROOF> {
  return PROOF.parse(jsonValue(contents))
}

export function readScripts(bytes: Buffer): z.infer<typeof SCRIPTS> {
  return SCRIPTS.parse(jsonValue(bytes))
}

export function readBrowser(bytes: Buffer): z.infer<typeof BROWSER> {
  return BROWSER.parse(jsonValue(bytes))
}

function isReport(value: unknown): value is SerializedReport {
  return REPORT.safeParse(value).success
}

export function readReport(contents: string | Buffer): SerializedReport {
  const report = jsonValue(contents)
  if (!isReport(report)) {
    throw new TypeError('Invalid serialized coverage report')
  }

  return report
}
