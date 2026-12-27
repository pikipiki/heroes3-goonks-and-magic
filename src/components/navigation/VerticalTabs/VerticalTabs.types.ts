import type { TabProps } from '@mui/material/Tab'
import type { TabsProps } from '@mui/material/Tabs'
import type { ReactNode, SyntheticEvent } from 'react'

export type VerticalTabsOrientation = 'vertical' | 'horizontal' | 'responsive'

export type VerticalTabValue = string | number

export interface VerticalTabsItem {
  key?: VerticalTabValue
  value?: VerticalTabValue
  id?: string
  disabled?: boolean
  controls?: string
  onClick?: TabProps['onClick']
  label?: ReactNode
}

interface VerticalTabsLayoutProps extends Omit<
  TabsProps,
  'value' | 'onChange' | 'orientation' | 'variant' | 'component' | 'children'
> {
  label?: string
  className?: string
  orientation?: VerticalTabsOrientation
  indicatorSide?: string
}

interface IndexedVerticalTabsProps extends VerticalTabsLayoutProps {
  value?: VerticalTabValue
  onChange?: (event: SyntheticEvent, value: VerticalTabValue) => void
  items?: readonly VerticalTabsItem[]
}

interface NamedVerticalTabsItem<
  Value extends VerticalTabValue,
> extends VerticalTabsItem {
  value: Value
}

interface NamedVerticalTabsProps<
  Value extends VerticalTabValue,
> extends VerticalTabsLayoutProps {
  value: Value
  onChange?: (event: SyntheticEvent, value: Value) => void
  items: readonly NamedVerticalTabsItem<Value>[]
}

export type VerticalTabsProps<Value extends VerticalTabValue> =
  IndexedVerticalTabsProps | NamedVerticalTabsProps<Value>
