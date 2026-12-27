import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('../..', import.meta.url))
const workflow = readFileSync(join(root, '.github/workflows/pages.yml'), 'utf8')
const jobs = Object.fromEntries(
  workflow
    .slice(workflow.indexOf('\njobs:\n') + '\njobs:\n'.length)
    .split(/^ {2}(?=[a-z-]+:$)/m)
    .filter(Boolean)
    .map((block) => [block.slice(0, block.indexOf(':')), block]),
)
const buildSteps = jobs.build.split(/^ {6}- /m).slice(1)

describe('the Pages workflow', () => {
  it('prepares the shared browser packages before any browser installation', () => {
    const prepared = buildSteps.findIndex((step) =>
      step.includes('browser-packages.sh prepare'),
    )
    const installed = buildSteps.findIndex((step) =>
      step.includes('--with-deps'),
    )

    expect(prepared).toBeGreaterThan(-1)
    expect(prepared).toBeLessThan(installed)
    expect(buildSteps[prepared]).toContain('continue-on-error: true')
    expect(buildSteps[prepared]).not.toContain('matrix.suite')
  })

  it('shares newly downloaded packages from a single suite', () => {
    const shared = buildSteps.filter((step) =>
      step.includes('steps.browser_packages.outputs.collected'),
    )

    expect(shared).toHaveLength(1)
    expect(shared[0]).toContain("matrix.suite == 'quality'")
  })

  it('deploys from main only after every suite, whatever the duration report does', () => {
    expect(Object.keys(jobs)).toEqual([
      'visual-reference',
      'build',
      'lifecycle',
      'durations',
      'deploy',
    ])
    expect(jobs.deploy).toMatch(
      /^deploy:\n {4}if: github\.ref == 'refs\/heads\/main'\n {4}needs: \[visual-reference, build, lifecycle\]\n/,
    )
    expect(jobs.durations).toContain('\n    needs: build\n')
    expect(jobs.durations).toContain('\n    continue-on-error: true\n')
    expect(jobs.durations).not.toContain('pages: write')
  })

  it('drops outdated screenshots before the comparisons can be skipped', () => {
    const reference = buildSteps.find((step) =>
      step.includes('GOONK_VISUAL_SKIP=1'),
    )
    const dropped = reference.indexOf('drop-outdated-references.sh')

    expect(dropped).toBeGreaterThan(reference.indexOf('gh run download'))
    expect(dropped).toBeLessThan(reference.indexOf('GOONK_VISUAL_SKIP=1'))
    expect(reference).toContain(
      'if [ "$outdated" = 0 ]; then baseline_ready=1; fi',
    )
    expect(reference.match(/baseline_ready=1/g)).toHaveLength(1)
  })

  it('keeps the six suites and gives each of them its own steps', () => {
    const suites = /suite: \[([^\]]+)\]/.exec(jobs.build)[1].split(', ')

    expect(suites).toEqual([
      'quality',
      'town-campaign',
      'troop-management',
      'hosted',
      'gameplay',
      'packaged-game',
    ])

    for (const suite of suites)
      expect(jobs.build).toContain(`matrix.suite == '${suite}'`)
  })
})

describe('the shared browser packages', () => {
  const trusted = 'libtrusted1_1%3a2.0-1_amd64.deb'
  const altered = 'libaltered1_1.0-1_amd64.deb'
  const digest = createHash('sha256').update('trusted').digest('hex')
  let sandbox

  const command = (name, body) =>
    writeFileSync(join(sandbox, 'bin', name), `#!/bin/sh\n${body}\n`, {
      mode: 0o755,
    })

  const restore = () =>
    spawnSync('bash', ['tests/quality/browser-packages.sh', 'restore'], {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${join(sandbox, 'bin')}:${process.env.PATH}`,
        RUNNER_TEMP: sandbox,
        SANDBOX: sandbox,
        GITHUB_REPOSITORY: 'fixture/repository',
        PACKAGES_RUN: '1',
        PACKAGES_NAME: 'browser-packages-fixture',
      },
    })

  beforeEach(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'browser-packages-'))
    mkdirSync(join(sandbox, 'bin'))
    command('sudo', 'echo "$@" >> "$SANDBOX/sudo.log"; cat > /dev/null 2>&1')
    command(
      'gh',
      `mkdir -p "$SANDBOX/browser-packages"
printf trusted > "$SANDBOX/browser-packages/${trusted}"
printf changed > "$SANDBOX/browser-packages/${altered}"`,
    )
    command(
      'apt-cache',
      `printf 'Package: libtrusted1\\nSHA256: ${digest}\\n\\nPackage: libaltered1\\nSHA256: ${digest}\\n'`,
    )
  })

  afterEach(() => rmSync(sandbox, { recursive: true }))

  it('removes an altered package of the same size before the installation', () => {
    expect('changed').toHaveLength('trusted'.length)

    const result = restore()
    const log = readFileSync(join(sandbox, 'sudo.log'), 'utf8')

    expect(result.status).toBe(0)
    expect(result.stdout).toContain(`Removed ${altered}`)
    expect(log).toContain(`/${trusted} /var/cache/apt/archives/`)
    expect(log).not.toContain(altered)
    expect(readdirSync(join(sandbox, 'browser-packages'))).toEqual([trusted])
  })

  it('asks only the locked Playwright for its system packages', () => {
    const script = readFileSync(
      join(root, 'tests/quality/browser-packages.sh'),
      'utf8',
    )

    expect(script).toContain('node node_modules/playwright-core/cli.js')
    expect(script).not.toMatch(/\b(?:npx|dlx|npm exec)\b/)
  })

  it('refuses an artifact without any signed package', () => {
    command('apt-cache', "printf 'Package: other\\nSHA256: 00\\n'")

    expect(restore().status).toBe(1)
    expect(readFileSync(join(sandbox, 'sudo.log'), 'utf8')).not.toContain('cp ')
  })
})
