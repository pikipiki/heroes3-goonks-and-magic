import { spawnSync } from 'node:child_process'
import { lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { z } from 'zod'
import {
  isBrowserSource,
  storedModule,
} from '../../tests/quality/browser-module-paths.mts'

const MAX_CORRECTIONS = 2
const OUTPUT_BUFFER_BYTES = 4 * 1024 * 1024
const PNPM = 'pnpm'
const QUALITY = ['--dir', 'tests/quality']
const REQUIRED_RULES = ['AGENTS.md', 'tests/quality/eslint.config.mjs']
const FORMAT = [
  'exec',
  'prettier',
  '--write',
  '--config',
  '../../prettier.config.mjs',
]
const BUILD_BROWSER = ['run', 'build:browser']
const LINT = ['run', 'lint']
const TYPES = ['run', 'check:types']
const TEST = ['exec', 'vitest', 'run', '--coverage.enabled']
const GENERATED_MODULE = /^generated\/web\/(?:[\w.-]+\/)*[\w.-]+\.mjs$/u
const SOURCE_PATH =
  /^(src|tests\/quality)\/(?:[\w.-]+\/)*[\w.-]+\.(?:mts|ts|tsx)$/u
const TEST_PATH = /\.test\.(?:mts|ts|tsx)$/u
const MALFORMED_PATH = /(?:^|\/)\.{1,2}(?:\/|$)/u
const MODULE_PLAN = z.strictObject({
  instruction: z.string().min(1),
  writes: z.array(z.string().regex(SOURCE_PATH)).min(2),
  tests: z.array(z.string().regex(SOURCE_PATH).regex(TEST_PATH)).min(1),
  rules: z.array(z.string()),
  types: z.array(z.string()).min(1),
  coverage: z
    .array(
      z.union([
        z.string().regex(SOURCE_PATH),
        z.string().regex(GENERATED_MODULE),
      ]),
    )
    .min(1),
  example: z.array(z.string()).min(1),
})
const TOKEN_COUNT = z.number().int().nonnegative()
const PROVIDER_REPLY = z.strictObject({
  files: z.array(z.strictObject({ path: z.string(), text: z.string() })),
  usage: z.strictObject({
    input: TOKEN_COUNT,
    cachedInput: TOKEN_COUNT,
    output: TOKEN_COUNT,
  }),
})

function isWithin(root: string, pathname: string): boolean {
  const local = relative(root, pathname)

  const traversesParent = local === '..' || local.startsWith(`..${sep}`)
  const relativePath = local.length > 0 && !isAbsolute(local)

  return relativePath && !traversesParent
}

function localPath(root: string, filename: string): string {
  const pathname = resolve(root, filename)
  if (
    isAbsolute(filename) ||
    MALFORMED_PATH.test(filename) ||
    !isWithin(root, pathname)
  ) {
    throw new Error(`Invalid checkout path ${filename}`)
  }

  const parent = dirname(pathname)
  if (
    realpathSync(parent) !== parent ||
    lstatSync(pathname, { throwIfNoEntry: false })?.isSymbolicLink()
  ) {
    throw new Error(`Linked checkout path ${filename}`)
  }

  return pathname
}

function run(executable: string, args: string[], root: string, input?: string) {
  const result = spawnSync(executable, args, {
    cwd: root,
    encoding: 'utf8',
    env:
      input === undefined
        ? {
            PATH: process.env.PATH,
            TMPDIR: process.env.TMPDIR,
            LANG: process.env.LANG,
            CI: 'true',
          }
        : process.env,
    input,
    maxBuffer: OUTPUT_BUFFER_BYTES,
  })

  if (result.error) {
    throw result.error
  }

  return result
}

function readTracked(
  root: string,
  names: string[],
): z.infer<typeof PROVIDER_REPLY>['files'] {
  return names.map((filename) => {
    localPath(root, filename)
    const result = run('git', ['show', `HEAD:${filename}`], root)
    if (result.status !== 0) {
      throw new Error(
        `Prompt input is absent from the committed revision: ${filename}`,
      )
    }

    return { path: filename, text: result.stdout }
  })
}

function stageIntent(root: string, files: string[]): void {
  const stage = run('git', ['add', '--intent-to-add', '--', ...files], root)
  if (stage.status !== 0) {
    throw new Error(stage.stderr)
  }
}

function validate(root: string, plan: z.infer<typeof MODULE_PLAN>): string {
  stageIntent(root, plan.writes)
  const browserSources = plan.writes.filter(isBrowserSource)
  const browserOutputs = browserSources.map((filename) =>
    storedModule(filename, true),
  )
  const formattedPaths = plan.writes.map((filename) =>
    localPath(root, filename),
  )
  const coverageFlags = plan.coverage.map(
    (filename) => `--coverage.include=${filename}`,
  )
  const checks = [
    [...FORMAT, ...formattedPaths],
    BUILD_BROWSER,
    LINT,
    TYPES,
    [...TEST, ...coverageFlags, ...plan.tests],
  ]
  const errors = []
  for (const check of checks) {
    const result = run(PNPM, [...QUALITY, ...check], root)
    if (
      check === BUILD_BROWSER &&
      result.status === 0 &&
      browserOutputs.length
    ) {
      stageIntent(root, browserOutputs)
    }

    if (result.status !== 0) {
      errors.push(
        [
          `pnpm ${[...QUALITY, ...check].join(' ')}`,
          result.stdout,
          result.stderr,
        ].join('\n'),
      )
    }
  }

  return errors.join('\n')
}

function supervise(
  root: string,
  plan: z.infer<typeof MODULE_PLAN>,
  adapter: string,
): void {
  const allowed = new Set(plan.writes)
  if (
    allowed.size !== plan.writes.length ||
    plan.tests.some((filename) => !allowed.has(filename))
  ) {
    throw new Error(
      'Declare each writable file once and include each targeted test in that list',
    )
  }

  for (const filename of allowed) {
    localPath(root, filename)
  }

  const context = {
    instruction: plan.instruction,
    writes: plan.writes,
    rules: readTracked(root, [...REQUIRED_RULES, ...plan.rules]),
    types: readTracked(root, plan.types),
    example: readTracked(root, plan.example),
  }
  const usage = []
  let previous: z.infer<typeof PROVIDER_REPLY>['files'] = []
  let diagnostics = ''
  for (let attempt = 0; attempt <= MAX_CORRECTIONS; attempt += 1) {
    const request = JSON.stringify({
      ...context,
      attempt,
      previous,
      diagnostics,
    })
    const response = run(process.execPath, [adapter], root, request)
    if (response.status !== 0) {
      throw new Error(
        response.stderr || 'DeepSeek adapter did not return a settled response',
      )
    }

    const reply = PROVIDER_REPLY.parse(JSON.parse(response.stdout))
    usage.push(reply.usage)
    const returned = new Set(reply.files.map(({ path }) => path))
    if (
      reply.files.length !== allowed.size ||
      plan.writes.some((filename) => !returned.has(filename))
    ) {
      throw new Error(
        'DeepSeek returned files outside the declared write set or omitted files',
      )
    }

    for (const { path, text } of reply.files) {
      writeFileSync(localPath(root, path), text)
    }

    diagnostics = validate(root, plan)
    if (!diagnostics) {
      console.log(JSON.stringify({ passed: true, corrections: attempt, usage }))

      return
    }

    previous = reply.files.map(({ path }) => ({
      path,
      text: readFileSync(localPath(root, path), 'utf8'),
    }))
  }

  console.error(
    JSON.stringify({
      passed: false,
      corrections: MAX_CORRECTIONS,
      usage,
      diagnostics,
    }),
  )
  process.exitCode = 1
}

const [, , checkout, planPath, adapterPath] = process.argv
if (!checkout || !planPath || !adapterPath) {
  throw new Error(
    'Usage: node deepseek-feedback.mts CHECKOUT PLAN.json SETTLED_ADAPTER.mts',
  )
}

const plan = MODULE_PLAN.parse(JSON.parse(readFileSync(planPath, 'utf8')))
supervise(realpathSync(checkout), plan, realpathSync(adapterPath))
