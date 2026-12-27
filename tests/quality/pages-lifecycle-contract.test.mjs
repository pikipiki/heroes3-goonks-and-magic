import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const workflow = readFileSync(
  new URL('../../.github/workflows/pages.yml', import.meta.url),
  'utf8',
)
const jobs = Object.fromEntries(
  workflow
    .slice(workflow.indexOf('\njobs:\n') + '\njobs:\n'.length)
    .split(/^(?= {2}[a-z][\w-]*:$)/mu)
    .map((job) => [job.trim().split(':', 1)[0], job]),
)

const stepsOf = (job) => job.split(/^(?= {6}- )/mu).slice(1)

const actionsOf = (job) =>
  new Set(Array.from(job.matchAll(/uses: (\S+)/gu), ([, action]) => action))

it('publishes only after every other job has passed', () => {
  const advisory = Object.keys(jobs).filter((name) =>
    /^ {4}continue-on-error: true$/mu.test(jobs[name]),
  )

  expect(advisory).toEqual(['durations'])

  const verifying = Object.keys(jobs).filter(
    (name) => name !== 'deploy' && !advisory.includes(name),
  )

  expect(verifying).toEqual(['visual-reference', 'build', 'lifecycle'])
  expect(jobs.deploy).toContain(`    needs: [${verifying.join(', ')}]\n`)
})

it('runs the lifecycle journeys beside the other suites within fixed limits', () => {
  expect(jobs.lifecycle).not.toMatch(/^ {4}(?:needs|if|continue-on-error):/mu)
  expect(jobs.lifecycle).toMatch(/^ {4}timeout-minutes: 25$/mu)

  const commands = stepsOf(jobs.lifecycle).filter((step) =>
    /^ {8}run:/mu.test(step),
  )

  expect(commands.at(-1)).toContain(
    'pnpm --dir tests/quality run test:lifecycle',
  )

  for (const step of commands) {
    expect(step).toMatch(/^ {8}timeout-minutes: (?:[3-9]|1[0-5])$/mu)
    expect(step).not.toMatch(/continue-on-error|\|\| true/u)
  }
})

it('installs the lifecycle tools from the lock files with the pinned actions', () => {
  const installs = jobs.lifecycle.match(/pnpm (?:--dir \S+ )?install.*/gu)

  expect(installs).toHaveLength(3)

  for (const install of installs)
    expect(install).toMatch(/ --frozen-lockfile --ignore-scripts$/u)

  const pinned = actionsOf(jobs.build)

  for (const action of actionsOf(jobs.lifecycle)) {
    expect(action).toMatch(/@[a-f\d]{40}$/u)
    expect(pinned).toContain(action)
  }
})
