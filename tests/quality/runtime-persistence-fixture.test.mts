import { afterEach, expect, test, vi } from 'vitest'

import * as runtime from '../../web/runtime-scheduling.mjs'
import {
  engineSavingTwice,
  persistenceSession,
  saveDetail,
} from './runtime-persistence-fixture.mts'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('rejects a module without the exported engine entry', async () => {
  const instantiate = vi.fn().mockResolvedValue({ instance: { exports: {} } })
  const hooks = { save: vi.fn<() => void>(), finish: vi.fn<() => void>() }

  vi.stubGlobal('WebAssembly', { instantiate })

  await expect(engineSavingTwice(hooks)).rejects.toThrow(
    'Missing engine export',
  )
})

test('rejects a save notification without a payload', () => {
  const event = new Event('goonk-save-persisted')

  expect(() => saveDetail(event)).toThrow('Missing save event detail')
})

test('requires a persistence callback after installation', () => {
  vi.spyOn(runtime, 'installRuntimeScheduling').mockImplementationOnce(vi.fn())

  expect(() => persistenceSession()).toThrow('Missing save callback')
})

test('requires runtime statistics after installation', () => {
  vi.spyOn(runtime, 'installRuntimeScheduling').mockImplementationOnce(
    (module) => {
      module.persistLocalSave = vi.fn<(path: string) => Promise<void>>()
    },
  )

  expect(() => persistenceSession()).toThrow('Missing save stats')
})
