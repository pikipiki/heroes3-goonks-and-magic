import { useId, useState } from 'react'

import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  SvgIcon,
} from '../../../components/material/components.mjs'
import { TownBuildingProjectSteps } from '../TownBuildingProjectSteps/TownBuildingProjectSteps'

import type { ReactElement, SyntheticEvent } from 'react'
import type { TownBuildingProjectProps } from './TownBuildingProject.types'

export function TownBuildingProject({
  label,
  goalLabel,
  goalName,
  expanded,
  steps,
  onExpanded,
}: TownBuildingProjectProps): ReactElement {
  const panelId = useId()
  const [isExpanded, setExpanded] = useState(expanded)

  function toggle(_event: SyntheticEvent, nextExpanded: boolean): void {
    setExpanded(nextExpanded)
    onExpanded(nextExpanded)
  }

  return (
    <Accordion
      className="building-project"
      aria-label={label}
      data-ui-accordion
      data-expanded={String(isExpanded)}
      expanded={isExpanded}
      onChange={toggle}
    >
      <AccordionSummary
        id={panelId + '-summary'}
        aria-controls={panelId + '-content'}
        data-ui-accordion-summary
        data-mui-component="AccordionSummary"
        expandIcon={
          <SvgIcon aria-hidden>
            <path d="M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z" />
          </SvgIcon>
        }
      >
        <Box component="span" data-ui-accordion-label>
          <span className="building-project-head">
            <small>{goalLabel}</small>
            <span>{goalName}</span>
          </span>
        </Box>
      </AccordionSummary>
      <AccordionDetails data-ui-accordion-content>
        <TownBuildingProjectSteps {...steps} />
      </AccordionDetails>
    </Accordion>
  )
}
