import type { SpellEntry } from '../recruitment-battle.types'

export interface SpellPickerProps {
  spells: readonly SpellEntry[]
  schools: readonly { id: string; name: string }[]
  school?: string | null
  onSchool?: (value: string) => void
  selected?: string | number | null | undefined
  onSelect?: ((id: string | number) => void) | undefined
  onChoose?: ((spell: SpellEntry | undefined) => void) | undefined
  oneClick?: boolean
  readOnly?: boolean
  lastSpell?: { enabled?: boolean } | null
  onReuse?: (spell: { enabled?: boolean } | null | undefined) => void
}

export interface SpellDetailsProps {
  readonly chosen: SpellEntry
}

export interface SpellTilesProps extends Pick<
  SpellPickerProps,
  'selected' | 'onSelect' | 'onChoose' | 'oneClick' | 'readOnly'
> {
  readonly filtered: readonly SpellEntry[]
}
