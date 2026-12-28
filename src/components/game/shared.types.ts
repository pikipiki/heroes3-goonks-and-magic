import type { BoxProps } from '@mui/material/Box'
import type { MouseEventHandler, ReactNode } from 'react'

export type GameText = (french: string, english: string) => string
export interface GameChildrenProps {
  readonly children?: ReactNode
}
export interface GameUIProviderProps extends GameChildrenProps {
  readonly language?: string
}
export interface GamePictureProps extends Omit<
  BoxProps<'img'>,
  'src' | 'alt' | 'component'
> {
  readonly src?: string | null | undefined
  readonly alt?: string | undefined
  readonly size?: number | string | undefined
}
export interface GameCostProps {
  readonly cost?: Readonly<Record<string, number>> | null | undefined
  readonly iconURL: (name: string) => string
  readonly labels?: Readonly<Record<string, string | undefined>> | undefined
}
export interface GameStatusProps extends GameChildrenProps {
  readonly busy?: boolean | undefined
  readonly error?: ReactNode
}
export interface GameActionProps extends GameChildrenProps {
  readonly onClick?: MouseEventHandler<HTMLButtonElement> | undefined
  readonly primary?: boolean | undefined
  readonly className?: string | undefined
  readonly disabled?: boolean | undefined
}
export interface GameSelectOption {
  readonly value: string | number
  readonly label: string
  readonly disabled?: boolean | undefined
}
export interface GameSelectFieldProps {
  readonly label?: string | undefined
  readonly value?: string | number | null | undefined
  readonly options: readonly GameSelectOption[]
  readonly onChange?: ((value: string) => void) | undefined
  readonly disabled?: boolean | undefined
}
export interface GameItemCopyProps {
  readonly title?: ReactNode
  readonly description?: ReactNode
}
