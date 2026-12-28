import type { ReactNode } from 'react'

export type ServiceKey = number | string

export type ServiceCost = Readonly<Record<string, number>>

export type ServiceLabels = Readonly<Record<string, string>>

export interface ServiceAssetProps {
  readonly iconURL: (name: string) => string
  readonly labels?: ServiceLabels | undefined
}

export interface TradeSelection {
  readonly give: ServiceKey
  readonly receive: ServiceKey
  readonly amount: number
}

export interface TradeQuote {
  readonly giveCost?: ServiceCost
  readonly receiveCost?: ServiceCost
  readonly reason?: string
  readonly canTrade?: boolean
}

export interface RankingPlayer {
  readonly id: ServiceKey
  readonly name: string
  readonly flag?: string
}

export interface RankingEntry {
  readonly playerId: ServiceKey
  readonly rank: number
  readonly value?: ReactNode
  readonly known?: boolean
}

export interface RankingMetric {
  readonly id: ServiceKey
  readonly name: string
  readonly entries: readonly RankingEntry[]
}

export interface RankingDetail {
  readonly id: ServiceKey
  readonly label: ReactNode
  readonly value?: ReactNode
  readonly known?: boolean
}

export interface RecoverySave {
  readonly id: ServiceKey
  readonly name: string
  readonly description?: string
  readonly dateLabel?: string
}

export interface ServiceOption {
  readonly value: ServiceKey
  readonly label: string
  readonly disabled?: boolean | undefined
}

export type DialogFieldValue =
  ServiceKey | boolean | readonly ServiceKey[] | null

export type DialogValues = Readonly<Partial<Record<string, DialogFieldValue>>>

export interface DialogFieldBase {
  readonly id: string
  readonly label: string
  readonly required?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly help?: ReactNode
  readonly min?: number
  readonly max?: number
}

export interface ChoiceDialogField extends DialogFieldBase {
  readonly type: 'select' | 'radio' | 'multiple'
  readonly options: readonly ServiceOption[]
}

export interface PlainDialogField extends DialogFieldBase {
  readonly type: 'checkbox' | 'number' | 'text'
  readonly options?: readonly ServiceOption[]
}

export type DialogField = ChoiceDialogField | PlainDialogField

export interface ConsequenceEntry {
  readonly id: ServiceKey
  readonly label: ReactNode
  readonly description?: ReactNode
}
