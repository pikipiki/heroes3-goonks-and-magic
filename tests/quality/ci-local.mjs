import { execFileSync, spawnSync } from 'node:child_process'
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))
const workflowPath = join(root, '.github/workflows/pages.yml')
const ciRoot = join(tmpdir(), 'goonk-ci-local')
const referenceStep = 'Restore the shared Pages visual reference'

function readWorkflow(path = workflowPath) {
  const json = execFileSync(
    'ruby',
    ['-ryaml', '-rjson', '-e', 'puts JSON.dump(YAML.load_file(ARGV[0]))', path],
    { encoding: 'utf8' },
  )
  return JSON.parse(json)
}

function parseArguments(argv) {
  const options = { suites: [], steps: [], list: false, keepGoing: false }
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index]
    if (value === '--suite') options.suites.push(argv[++index])
    else if (value === '--step') options.steps.push(argv[++index])
    else if (value === '--list') options.list = true
    else if (value === '--keep-going') options.keepGoing = true
    else throw new Error(`Unknown argument ${value}`)
  }
  return options
}

function stepApplies(step, suite) {
  const condition = String(step.if ?? '')
    .replace(/^\$\{\{|\}\}$/g, '')
    .replace(/!cancelled\(\)(\s*&&)?/, '')
    .trim()
  if (!condition) return true
  const suites = [...condition.matchAll(/matrix\.suite == '([^']+)'/g)].map(
    (match) => match[1],
  )
  if (!suites.length) throw new Error(`Unsupported condition: ${step.if}`)
  return suites.includes(suite)
}

function isLocalStep(step) {
  if (step.uses || !step.run) return false
  if (
    step.run.trim() === 'npm ci' ||
    step.run.trim() === 'pnpm install --frozen-lockfile --ignore-scripts'
  )
    return false
  return !/^Install /.test(step.name ?? '')
}

function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
}

function repositorySlug() {
  const remote = git('remote', 'get-url', 'origin')
  return remote.replace(/^.*github\.com[:/]/, '').replace(/\.git$/, '')
}

function expressionValue(expression, context) {
  const name = expression.trim()
  if (name === 'github.token') return context.token()
  if (name === 'github.event.before') return git('rev-parse', 'origin/main')
  if (name === 'runner.temp') return context.env.RUNNER_TEMP
  if (name === 'matrix.suite') return context.suite
  if (name.startsWith('env.')) return context.env[name.slice(4)] ?? ''
  if (name.startsWith('vars.')) return process.env[name.slice(5)] ?? ''
  throw new Error(`Unsupported expression: ${expression}`)
}

function expand(value, context) {
  return String(value).replace(/\$\{\{([^}]+)\}\}/g, (_match, expression) =>
    expressionValue(expression, context),
  )
}

function readEnvironmentFile(path) {
  const values = {}
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const separator = line.indexOf('=')
    if (separator > 0)
      values[line.slice(0, separator)] = line.slice(separator + 1)
  }
  return values
}

function localVisualChanges(referenceSha) {
  const messages = git('log', '--format=%B', `${referenceSha}..HEAD`)
  const declared = messages
    .split('\n')
    .map(
      (line) =>
        line.match(
          /^visual-change:\s*([a-z0-9-]+(?:\s*,\s*[a-z0-9-]+)*)\s*$/i,
        )?.[1] ?? '',
    )
    .flatMap((line) => line.split(/[\s,]+/))
    .filter(Boolean)
  const extra = (process.env.GOONK_VISUAL_CHANGES ?? '').split(/[\s,]+/)
  return [...new Set([...declared, ...extra.filter(Boolean)])].join(' ')
}

function portIsBusy(port) {
  const probe = ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN']
  return spawnSync('lsof', probe).status === 0
}

function freePort(port) {
  let candidate = Number(port)
  while (portIsBusy(candidate)) candidate += 1
  return String(candidate)
}

function stepEnvironment(step, context) {
  const environment = { ...context.env }
  const declared = step.env ?? {}
  const port = declared.PORT ? freePort(declared.PORT) : ''
  for (const [key, value] of Object.entries(declared)) {
    const expanded = expand(value, context)
    environment[key] = port
      ? expanded.replaceAll(`:${declared.PORT}`, `:${port}`)
      : expanded
  }
  if (port) environment.PORT = port
  return environment
}

function runStep(step, context) {
  const environment = stepEnvironment(step, context)
  writeFileSync(context.outputFile, '')
  const started = Date.now()
  const result = spawnSync('bash', ['-e', '-c', expand(step.run, context)], {
    cwd: root,
    env: environment,
    stdio: 'inherit',
    timeout: (step['timeout-minutes'] ?? 60) * 60_000,
  })
  Object.assign(context.env, readEnvironmentFile(context.envFile))
  if (step.name === referenceStep) {
    const referenceSha = context.env.GOONK_VISUAL_REFERENCE_SHA
    context.env.GOONK_VISUAL_CHANGES = localVisualChanges(referenceSha)
    console.log(
      `Local declared visual changes: ${context.env.GOONK_VISUAL_CHANGES || 'none'}`,
    )
  }
  const minutes = ((Date.now() - started) / 60_000).toFixed(1)
  const passed = result.status === 0
  console.log(`${passed ? 'PASS' : 'FAIL'} ${step.name} (${minutes} min)`)
  return passed
}

function createContext(suite) {
  const runnerTemp = join(ciRoot, suite)
  mkdirSync(runnerTemp, { recursive: true })
  const envFile = join(runnerTemp, 'github-env')
  const outputFile = join(runnerTemp, 'github-output')
  writeFileSync(envFile, '')
  let cachedToken = ''
  return {
    suite,
    envFile,
    outputFile,
    token: () =>
      (cachedToken ||= execFileSync('gh', ['auth', 'token'], {
        encoding: 'utf8',
      }).trim()),
    env: {
      ...process.env,
      CI: 'true',
      GOONK_VISUAL_BASELINE_DISABLED: '1',
      GITHUB_ACTIONS: 'false',
      GITHUB_ENV: envFile,
      GITHUB_OUTPUT: outputFile,
      GITHUB_REPOSITORY: repositorySlug(),
      GITHUB_SHA: git('rev-parse', 'origin/main'),
      RUNNER_TEMP: runnerTemp,
    },
  }
}

function runSuite(suite, steps, options, artifact) {
  console.log(`\n=== Suite ${suite} ===`)
  const context = createContext(suite)
  context.env.GOONK_SHARED_VISUAL_REFERENCE_ARTIFACT = artifact
  const failures = []
  for (const step of steps) {
    if (!isLocalStep(step) || !stepApplies(step, suite)) continue
    const selected =
      !options.steps.length ||
      step.name === referenceStep ||
      options.steps.some((part) => step.name?.includes(part))
    if (!selected) continue
    console.log(`\n--- ${step.name}`)
    if (runStep(step, context)) continue
    failures.push(step.name)
    if (!options.keepGoing) break
  }
  return failures
}

function runQualificationSuites() {
  const workflow = readWorkflow(join(root, '.github/workflows/qualify-lot.yml'))
  const context = createContext('qualification-suites')
  const installPnpm = /^npm install --global (pnpm@[^ ]+) --ignore-scripts$/
  const steps = workflow.jobs.suites.steps.filter((step) => step.run)
  const setup = steps.find((step) => installPnpm.test(step.run))
  const version = setup?.run.match(installPnpm)?.[1]?.split('@')[1]
  const installed = execFileSync('pnpm', ['--version'], {
    encoding: 'utf8',
  }).trim()
  if (version !== installed)
    throw new Error(`Qualification requires pnpm ${version}`)
  for (const step of steps) {
    if (!runStep({ ...step, name: step.name ?? step.run }, context))
      return false
  }
  return true
}

if (process.argv[2] === '--qualification-suites') {
  process.exit(runQualificationSuites() ? 0 : 1)
}

const options = parseArguments(process.argv.slice(2))
const build = readWorkflow().jobs.build
const allSuites = build.strategy.matrix.suite
const suites = options.suites.length ? options.suites : allSuites
for (const suite of suites) {
  if (!allSuites.includes(suite)) throw new Error(`Unknown suite ${suite}`)
}
if (options.list) {
  for (const suite of suites) {
    console.log(`\n${suite}`)
    for (const step of build.steps) {
      if (isLocalStep(step) && stepApplies(step, suite))
        console.log(`  ${step.name}`)
    }
  }
} else {
  const reference = createContext('shared-visual-reference')
  const referenceBuild = {
    name: 'Build the shared Pages visual reference',
    run: 'bash tests/quality/visual-reference.sh',
    env: { GH_TOKEN: '${{ github.token }}' },
  }
  if (!runStep(referenceBuild, reference)) process.exit(1)
  const artifact = join(
    reference.env.RUNNER_TEMP,
    'goonk-visual-reference-artifact',
  )
  const report = {}
  for (const suite of suites)
    report[suite] = runSuite(suite, build.steps, options, artifact)
  console.log('\n=== Summary ===')
  for (const [suite, failures] of Object.entries(report)) {
    console.log(
      `${failures.length ? 'FAIL' : 'PASS'} ${suite}${failures.length ? `: ${failures.join(', ')}` : ''}`,
    )
  }
  appendFileSync(
    join(ciRoot, 'history.log'),
    `${new Date().toISOString()} ${git('rev-parse', '--short', 'HEAD')} ${JSON.stringify(report)}\n`,
  )
  if (Object.values(report).some((failures) => failures.length))
    process.exitCode = 1
}
