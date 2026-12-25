import type { Wording } from './gameText.types'

export interface StatLine {
  readonly name: string
  readonly short: string
  readonly value: string
}

export interface HallFormView {
  readonly unitId: number
  readonly name: string
  readonly label: string
  readonly rank: string
  readonly locked: boolean
  readonly selected: boolean
  readonly cost: readonly number[]
}

export interface HallFamilyView {
  readonly level: number
  readonly title: string
  readonly stock: string
  readonly forms: readonly HallFormView[]
}

export interface HallPriceView {
  readonly heading: string
  readonly label: string
  readonly cost: readonly number[]
  readonly quantity: number
}

export interface HallQuantityView {
  readonly shown: string
  readonly amount: number
  readonly maximum: number
  readonly blocked: boolean
}

export interface HallPurchaseView {
  readonly label: string
  readonly unlocks: boolean
  readonly disabled: boolean
}

export interface HallOfferView {
  readonly unitId: number
  readonly name: string
  readonly locked: boolean
  readonly price: HallPriceView
  readonly stats: readonly StatLine[]
  readonly quantity: HallQuantityView
  readonly purchase: HallPurchaseView
}

export interface RecruitmentHallView {
  readonly families: readonly HallFamilyView[]
  readonly offer: HallOfferView | null
  readonly canRecruitAll: boolean
}

export type Translate = Wording['translate']
