export interface ExperienceDiagnostic {
  source: string
  line: number
  code: 'malformed-row' | 'integer-range'
}

export type RankValues = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
]

export interface ExperienceRow {
  creature: number
  code: string
  modifier: string
  values: RankValues
  comment: string
  source: string
  line: number
}
