import { Box, Tab, Tabs } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type { TownBuildingTabsProps } from './TownBuildingTabs.types'

export function TownBuildingTabs({
  landscape,
  label,
  selected,
  items,
}: TownBuildingTabsProps): ReactElement {
  const orientation = landscape ? 'vertical' : 'horizontal'
  const variant = landscape ? 'standard' : 'fullWidth'

  return (
    <Tabs
      component="nav"
      className="ui-vertical-tabs building-tabs"
      data-ui-tabs
      data-ui-tabs-landscape
      data-indicator-side="left"
      aria-label={label}
      value={selected}
      orientation={orientation}
      variant={variant}
    >
      {items.map((tabOption) => (
        <Tab
          key={tabOption.status}
          value={tabOption.status}
          type="button"
          id={`building-tab-${tabOption.status}`}
          aria-controls="construction-building-list"
          data-building-tab={tabOption.status}
          data-mui-component="Tab"
          label={
            <Box component="span" className="ui-tab-label">
              {tabOption.label + ' '}
              <span className="building-count">{tabOption.count}</span>
            </Box>
          }
        />
      ))}
    </Tabs>
  )
}
