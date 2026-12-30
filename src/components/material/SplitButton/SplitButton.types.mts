import type { ButtonProps } from '@mui/material/Button'
import type { ButtonGroupProps } from '@mui/material/ButtonGroup'
import type { Key, MouseEventHandler, PointerEvent, ReactNode } from 'react'
import type { isPointerClick } from '../../../browser/touch-geometry.mjs'

export interface MenuPressEvent {
  readonly nativeEvent: Parameters<typeof isPointerClick>[0]
  stopPropagation(): void
}

export interface MenuPressHandlers {
  readonly onPointerDownCapture: (event?: PointerEvent<HTMLElement>) => void
  readonly onClickCapture: (event: MenuPressEvent) => void
}

export interface SplitButtonOption {
  readonly value?: Key
  readonly label?: ReactNode
  readonly disabled?: boolean
}

export interface SplitButtonProps extends Omit<ButtonGroupProps, 'onSelect'> {
  readonly options?: readonly SplitButtonOption[]
  readonly value?: Key
  readonly onConfirm?: MouseEventHandler<HTMLButtonElement>
  readonly onSelect?: (
    value: Key | undefined,
    option: SplitButtonOption,
  ) => void
  readonly menuLabel?: string
  readonly confirmProps?: ButtonProps
}
