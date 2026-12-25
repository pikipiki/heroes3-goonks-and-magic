import type { ProgressionServices } from '../browser/progression-choices.mjs'

export interface OfferView {
  readonly index: number
  readonly label: string
  readonly icon: number | null
  readonly effects: readonly string[]
  readonly selected: boolean
  readonly disabled: boolean
  readonly status: string
}

export interface FamilyView {
  readonly value: string
  readonly label: string
}

export interface ProgressionView {
  readonly title: string
  readonly prompt: string | null
  readonly rules: string
  readonly families: readonly FamilyView[]
  readonly family: string
  readonly offers: readonly OfferView[]
  readonly summary: string
  readonly confirmLabel: string
  readonly confirmDisabled: boolean
  readonly leaveLabel: string | null
}

export type Describe = ProgressionServices['describe']
