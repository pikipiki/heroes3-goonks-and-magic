import { Box, Tab, Tabs, useMediaQuery } from '../../../ui/components.mjs'

import type { ReactElement } from 'react'
import type { VerticalTabsProps, VerticalTabValue } from './VerticalTabs.types'

export function VerticalTabs<Value extends VerticalTabValue>({
  value,
  onChange,
  items = [],
  label,
  className = '',
  orientation = 'vertical',
  indicatorSide = 'left',
  ...props
}: VerticalTabsProps<Value>): ReactElement {
  const landscape = useMediaQuery('(orientation: landscape)')
  const isResponsive = orientation === 'responsive'
  const isVertical = isResponsive ? landscape : orientation === 'vertical'
  const resolvedOrientation = isVertical ? 'vertical' : 'horizontal'
  const classes = className
    ? `ui-vertical-tabs ${className}`
    : 'ui-vertical-tabs'

  return (
    <Tabs
      {...props}
      key={resolvedOrientation}
      component="nav"
      orientation={resolvedOrientation}
      variant={isVertical ? 'standard' : 'fullWidth'}
      value={value}
      onChange={onChange}
      className={classes}
      aria-label={label}
      data-indicator-side={indicatorSide}
    >
      {items.map((tabEntry, index) => (
        <Tab
          key={tabEntry.key ?? tabEntry.value ?? index}
          value={tabEntry.value ?? index}
          id={tabEntry.id}
          disabled={tabEntry.disabled}
          aria-controls={tabEntry.controls}
          onClick={tabEntry.onClick}
          data-mui-component="Tab"
          label={
            <Box component="span" className="ui-tab-label">
              {tabEntry.label}
            </Box>
          }
        />
      ))}
    </Tabs>
  )
}
