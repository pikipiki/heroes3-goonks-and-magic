import type { LodEntry } from './scripts-tum-fixtures.types.mts'

export interface ArchiveFixture {
  sourcesDir?: string | undefined
  smallDef?: Buffer
  largeDef?: Buffer
  pacEntries?: LodEntry[]
  preExistingTarget?: boolean
  archiveDirectory?: boolean
  archiveTooLarge?: boolean
  checkRealDigest?: boolean
}
