import type { Initializer, Program, ProgramSource } from './importer.mjs'

interface NativeSource extends Program {
  originalSha256: string
  exceptions: { kind: string; originalSha256: string }[]
}

interface NativeScenario {
  member: string
  mapSha256: string
  programs: NativeSource[]
  program: Program & { mapSha256: string; source: string }
}

interface NativeCampaign {
  sourceArchiveSha256: string
  scenarios: NativeScenario[]
  executionValidated: false
}

export function compileNativeSource(source: ProgramSource): NativeSource
export function compileNativeCampaign(file: string): NativeCampaign
export function mergeNativeInitializers(programs: Program[]): Initializer[]
