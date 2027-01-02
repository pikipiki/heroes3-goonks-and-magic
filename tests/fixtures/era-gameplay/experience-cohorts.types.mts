export type Specification = [number, string, number]
export interface Bonus {
  sourceId: number
  nativeId: string
  sourceLine: number
  sourceOrdinal: number
  cacheSlot: number
  code: string
  spell: number
  chances: number[]
}
export interface DwellingBonus extends Bonus {
  existingSourceOwner: boolean
}
export interface Cohort<Row extends Bonus> {
  cohortSha256: string
  rows: Row[]
}
export interface Compilation<Row extends Bonus> extends Cohort<Row> {
  schemaVersion: number
  contract: string
  archiveSha256: string
}
