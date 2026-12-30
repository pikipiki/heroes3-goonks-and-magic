import { fileURLToPath } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'

import type { HillFortContractView } from './native-fixtures/hill-fort-contract-view.d.mts'

vi.mock('../../generated/web/hill-fort.mjs', () => ({
  createHillFort: (
    options: Parameters<HillFortContractView>[0],
  ): ReturnType<HillFortContractView> =>
    globalThis.hillFortContractView(options),
}))

const launch = process.argv

afterEach(() => {
  process.argv = launch
  vi.restoreAllMocks()
})

it('keeps requests, acknowledgements and navigation in step with the engine', async () => {
  const report = vi.spyOn(console, 'log').mockReturnValue(undefined)
  const workspace = fileURLToPath(new URL('../..', import.meta.url))

  process.argv = [...launch.slice(0, 2), workspace]
  await import('./native-fixtures/hill-bridge-contract.mjs')

  expect(report).toHaveBeenCalledExactlyOnceWith(
    'Hill fort bridge request throttling, acknowledgements and navigation restoration verified.',
  )
})
