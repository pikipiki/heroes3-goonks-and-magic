import { writeFileSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'
import QualificationFilesReporter from './qualify-coverage-files.mts'

vi.mock(import('node:fs'), () => ({ writeFileSync: vi.fn() }))

afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

it('records the actual test files with the same project keys as discovery', () => {
  const reporter = new QualificationFilesReporter()
  const destination = '/runner/coverage-files.json'
  const modules = [
    { moduleId: '/quality/shell.test.mts', project: { name: 'node' } },
    { moduleId: '/quality/layout.test.mts', project: { name: '' } },
  ]

  vi.stubEnv('QUALIFICATION_FILES', destination)
  reporter.onTestRunEnd(modules)

  expect(writeFileSync).toHaveBeenCalledExactlyOnceWith(
    destination,
    JSON.stringify([
      { file: '/quality/shell.test.mts', projectName: 'node' },
      { file: '/quality/layout.test.mts' },
    ]),
  )
})

it('fails when the qualification cannot persist its file manifest', () => {
  const reporter = new QualificationFilesReporter()

  vi.stubEnv('QUALIFICATION_FILES', undefined)

  expect(() => reporter.onTestRunEnd([])).toThrow('test file manifest')
  expect(writeFileSync).not.toHaveBeenCalled()
})
