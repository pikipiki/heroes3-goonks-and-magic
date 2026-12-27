import { Box, Tab, Tabs } from '../../../ui/components.mjs'

import type { ReactNode } from 'react'
import type { CreatureDetailTabsProps } from './CreatureDetailTabs.types'

export function CreatureDetailTabs({
  selected,
  label,
  descriptionLabel,
  statisticsLabel,
  onSelect,
}: CreatureDetailTabsProps): ReactNode {
  function selectDescription(): void {
    onSelect('description')
  }

  function selectStatistics(): void {
    onSelect('statistics')
  }

  return (
    <Tabs
      component="nav"
      orientation="horizontal"
      variant="fullWidth"
      value={selected}
      className="ui-vertical-tabs creature-inspection__tabs"
      data-ui-tabs
      data-indicator-side="left"
      aria-label={label}
    >
      <Tab
        value="description"
        onClick={selectDescription}
        type="button"
        id="creature-tab-description"
        aria-controls="creature-tab-panel"
        aria-pressed={selected === 'description'}
        data-creature-tab="description"
        data-mui-component="Tab"
        label={
          <Box component="span" className="ui-tab-label">
            {descriptionLabel}
          </Box>
        }
      />
      <Tab
        value="statistics"
        onClick={selectStatistics}
        type="button"
        id="creature-tab-statistics"
        aria-controls="creature-tab-panel"
        aria-pressed={selected === 'statistics'}
        data-creature-tab="statistics"
        data-mui-component="Tab"
        label={
          <Box component="span" className="ui-tab-label">
            {statisticsLabel}
          </Box>
        }
      />
    </Tabs>
  )
}
