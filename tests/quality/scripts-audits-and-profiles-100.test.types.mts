import type * as ProfileBuilder from '../../scripts/build-creature-combat-profiles.mjs'

export interface AuditPatch {
  components?: string[][]
  screenNeeds?: Record<string, [string, string[]]>
  variantLabelsEn?: Record<string, string[]>
  specificationsEn?: Record<string, string>
  registry?: Record<string, string[]>
  compSource?: string
}

export type OutputFiles = [string, string][]

export interface ProfileResult {
  mod: typeof ProfileBuilder
  writes: OutputFiles
}

export interface AuditFileSystem {
  readFileSync(file: string | URL): string
  writeFileSync(target: string | URL, body: string): void
}
