import type { RecruitForm } from '../browser/engine/weekly-recruits-schema.mjs'

export interface RecruitLineView {
  readonly level: number
  readonly portrait: RecruitForm
  readonly forms: readonly RecruitForm[]
  readonly summoned: boolean
  readonly stock: number
  readonly nextWeek: string
}

export interface RecruitTownView {
  readonly id: number
  readonly name: string
}

export interface LoadingRecruits {
  readonly kind: 'loading'
}

export interface NoRecruitTown {
  readonly kind: 'empty'
  readonly week: string
}

export interface TownRecruits {
  readonly kind: 'town'
  readonly week: string
  readonly daysLeft: number
  readonly town: RecruitTownView
  readonly towns: readonly RecruitTownView[]
  readonly lines: readonly RecruitLineView[]
}

export type WeeklyRecruitsView = LoadingRecruits | NoRecruitTown | TownRecruits
