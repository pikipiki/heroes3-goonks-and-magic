export interface RecruitedUnit {
  readonly id: number
  readonly key: string
  readonly name: string
  readonly icon: string
}

export interface RecruitRow {
  readonly level: number
  readonly count: number
  readonly unit: RecruitedUnit
  readonly recruited?: number
}
