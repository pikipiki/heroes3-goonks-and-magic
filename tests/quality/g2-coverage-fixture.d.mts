import type { Mock } from 'vitest'
import type {
  ProofChecks,
  ProofRegistry,
  ProofReview,
  ProofRun,
  Variant,
  runCoverage,
} from './g2-coverage.mjs'

export const published: string
export const older: string
export const absent: string
export const online: string
export const registry: ProofRegistry
export const catalogue: readonly Variant[]

export function pagesRun(
  number: number,
  sha: string,
  conclusion: string,
  declared?: string,
): ProofRun & { readonly log: string; readonly conclusion: string }

export function replayRun(
  number: number,
  sha: string,
  conclusion: string,
): Omit<ProofRun, 'evidence'> & {
  readonly evidence: { mode: string; reference: string; candidate: string }
}

export function isFresh(sha: string): boolean
export const context: ProofChecks & { readonly reviews: readonly ProofReview[] }
export function fakeCommands(
  runs: readonly ProofRun[],
): Mock<(command: string, args: readonly string[]) => string>
export const readJson: Parameters<typeof runCoverage>[2]
