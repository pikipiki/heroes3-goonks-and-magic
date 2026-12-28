import type { Key, MouseEventHandler, ReactNode, SyntheticEvent } from 'react'
import type { TabsProps } from '@mui/material/Tabs'

export type VerticalTabsValue = string | number
export type VerticalTabsOrientation = 'vertical' | 'horizontal' | 'responsive'

export interface VerticalTabEntry<Value extends VerticalTabsValue> {
  readonly key?: Key
  readonly value?: Value
  readonly label: ReactNode
  readonly id?: string
  readonly disabled?: boolean
  readonly controls?: string
  readonly onClick?: MouseEventHandler<HTMLElement>
}

export interface VerticalTabsProps<
  Value extends VerticalTabsValue,
> extends Omit<TabsProps, 'value' | 'orientation' | 'onChange'> {
  readonly value: Value
  readonly onChange?: (event: SyntheticEvent, value: Value) => void
  readonly items?: readonly VerticalTabEntry<Value>[]
  readonly label?: string
  readonly orientation?: VerticalTabsOrientation
  readonly indicatorSide?: 'left' | 'right'
}
