import { useId } from 'react'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  SvgIcon,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { SetupDisclosureProps } from './SetupDisclosure.types'

export function SetupDisclosure({
  className,
  title,
  open,
  busy,
  summaryRef,
  attributes,
  children,
  onToggle,
}: SetupDisclosureProps): ReactNode {
  const name = useId()

  return (
    <Accordion
      {...attributes}
      className={className}
      expanded={open}
      aria-busy={busy}
      data-ui-accordion
      data-expanded={open}
      onChange={(_event, isOpen) => onToggle(isOpen)}
    >
      <AccordionSummary
        ref={summaryRef}
        id={`${name}-summary`}
        aria-controls={`${name}-content`}
        data-ui-accordion-summary
        expandIcon={
          <SvgIcon aria-hidden>
            <path d="M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z" />
          </SvgIcon>
        }
      >
        <Box component="span" data-ui-accordion-label>
          {title}
        </Box>
      </AccordionSummary>
      <AccordionDetails data-ui-accordion-content>{children}</AccordionDetails>
    </Accordion>
  )
}
