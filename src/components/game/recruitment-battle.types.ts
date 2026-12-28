import type { CSSProperties } from 'react'

export type RosterColumnStyle = CSSProperties & {
  readonly '--gx-forms': number
}

export type ResourceCost = Readonly<Record<string, number>>

export type ResourceLabels = Readonly<Record<string, string>>

export interface SpellEntry {
  readonly id: number | string
  readonly name: string
  readonly school?: string
  readonly mana?: number
  readonly enabled?: boolean
  readonly image?: string | null
  readonly description?: string
  readonly targetLabel?: string
  readonly reason?: string
}
