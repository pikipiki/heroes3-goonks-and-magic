import type { Wording } from './gameText.types'

export interface FortTroopView {
  readonly slot: number
  readonly name: string
  readonly label: string
  readonly details: string
  readonly cost: readonly number[] | null
  readonly checked: boolean
  readonly disabled: boolean
}

export interface FortButton {
  readonly label: string
  readonly disabled: boolean
}

export interface HillFortView {
  readonly title: string
  readonly help: string
  readonly troops: readonly FortTroopView[]
  readonly heading: string
  readonly total: readonly number[] | null
  readonly status: string
  readonly secondary: FortButton
  readonly primary: FortButton
  readonly closeDisabled: boolean
}

export type Translate = Wording['translate']
