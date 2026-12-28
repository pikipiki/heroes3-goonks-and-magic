import type { HostingStartupInput } from './hosting-startup-gate.types.mts'
import type { HostingStartupResult } from './hosting-startup-gate.types.mts'

const SECURE_REQUIRED = 'secure-required'
const GAME = 'game'
const WORKER_REQUIRED = 'worker-required'
const INSTALL = 'install'

export function hostingStartupGate(
  input: HostingStartupInput,
): HostingStartupResult {
  if (!input.secure) {
    return SECURE_REQUIRED
  }

  if (input.isolated) {
    return GAME
  }

  if (!input.workerAvailable) {
    return WORKER_REQUIRED
  }

  return INSTALL
}
