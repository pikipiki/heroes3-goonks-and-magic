import type { DrawPicture, SpellPictures } from '../../../browser/spellbook.mjs'

export interface SpellIconProps {
  readonly spellId: number
  readonly pictures: SpellPictures
}

export interface MissingIcon {
  readonly spellId: number
  readonly draw: DrawPicture | null
}
