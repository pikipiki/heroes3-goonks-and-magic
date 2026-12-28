import type { ButtonProps } from '@mui/material/Button'
import type { ButtonGroupProps } from '@mui/material/ButtonGroup'
import type {
  Key,
  MouseEventHandler,
  PointerEventHandler,
  ReactNode,
} from 'react'

export interface MenuPressHandlers {
  readonly onPointerDownCapture: PointerEventHandler<HTMLElement>
  readonly onClickCapture: MouseEventHandler<HTMLElement>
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
