import { expect, it } from 'vitest'

import { hostingStartupGate } from '../../generated/web/hosting-startup-gate.mjs'

it('requires a secure context before considering isolation or worker access', () => {
  expect(
    hostingStartupGate({
      secure: false,
      isolated: true,
      workerAvailable: true,
    }),
  ).toBe('secure-required')
})

it('opens an already isolated game and otherwise requires a worker', () => {
  expect(
    hostingStartupGate({
      secure: true,
      isolated: true,
      workerAvailable: false,
    }),
  ).toBe('game')
  expect(
    hostingStartupGate({
      secure: true,
      isolated: false,
      workerAvailable: false,
    }),
  ).toBe('worker-required')
  expect(
    hostingStartupGate({
      secure: true,
      isolated: false,
      workerAvailable: true,
    }),
  ).toBe('install')
})
