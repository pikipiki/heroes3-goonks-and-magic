import { useRef } from 'react'
import { Box, Button } from '../../../components/material/components.mjs'
import { SelectSetting } from '../../setup/SelectSetting/SelectSetting'
import { SetupDisclosure } from '../../setup/SetupDisclosure/SetupDisclosure'
import type { ReactNode } from 'react'
import type { ScenarioFiltersProps } from './ScenarioFilters.types'

export function ScenarioFilters({
  title,
  fields,
  count,
  resetLabel,
  resettable,
  open,
  onToggle,
  onFilter,
  onReset,
}: ScenarioFiltersProps): ReactNode {
  const summary = useRef<HTMLDivElement>(null)

  function reset(): void {
    onReset()
    summary.current?.focus({ preventScroll: true })
  }

  return (
    <Box className="scenario-filters">
      <SetupDisclosure
        className="scenario-filter-disclosure"
        title={title}
        open={open}
        summaryRef={summary}
        onToggle={onToggle}
      >
        <Box className="scenario-filter-fields">
          {fields.map(({ name, label, value, choices }) => (
            <SelectSetting
              key={name}
              label={label}
              value={value}
              choices={choices}
              onChange={(wanted) => onFilter(name, wanted)}
            />
          ))}
        </Box>
      </SetupDisclosure>
      <Box className="scenario-filter-status">
        <Box component="span" role="status">
          {count}
        </Box>
        {resettable && (
          <Button type="button" onClick={reset}>
            {resetLabel}
          </Button>
        )}
      </Box>
    </Box>
  )
}
