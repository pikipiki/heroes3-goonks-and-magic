import type { ForwardedRef } from 'react'
import type { MenuProps } from '@mui/material/Menu'
import type { SelectProps } from '@mui/material/Select'
import type { SelectMenuDirection } from '../../../browser/ui/adaptive-select-geometry.types.mjs'

export type ForwardedTrigger = ForwardedRef<HTMLElement>
export type UpwardSelectMenuProps = Partial<MenuProps>
export type MenuPaperSlot = NonNullable<
  NonNullable<MenuProps['slotProps']>['paper']
>
export type PaperSlotFactory = Extract<
  MenuPaperSlot,
  (...argumentsList: never[]) => unknown
>
export type PaperSlotOwner = Parameters<PaperSlotFactory>[0]
export type PaperStyle = ReturnType<PaperSlotFactory> & {
  readonly 'data-ui-select-direction'?: 'down' | 'up'
}
export type UpwardSelectProps = SelectProps<string> & {
  readonly menuDirection?: SelectMenuDirection
}
