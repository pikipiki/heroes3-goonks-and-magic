import type { TabProps } from '@mui/material/Tab'
import type { TabsProps } from '@mui/material/Tabs'
import type { ReactNode, SyntheticEvent } from 'react'

export type VerticalTabsOrientation = 'vertical' | 'horizontal' | 'responsive'

export interface VerticalTabsItem {
  key?: string | number
  value?: string | number
  id?: string
  disabled?: boolean
  controls?: string
  onClick?: TabProps['onClick']
  label?: ReactNode
}

export interface VerticalTabsProps extends Omit<
  TabsProps,
  'value' | 'onChange' | 'orientation' | 'variant' | 'component' | 'children'
> {
  value?: string | number
  onChange?: (event: SyntheticEvent, value: string | number) => void
  items?: readonly VerticalTabsItem[]
  label?: string
  className?: string
  orientation?: VerticalTabsOrientation
  indicatorSide?: string
}
