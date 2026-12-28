import {
  Step,
  StepButton,
  Stepper,
} from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type { TownBuildingProjectStepsProps } from './TownBuildingProjectSteps.types'

export function TownBuildingProjectSteps({
  label,
  activeId,
  steps,
}: TownBuildingProjectStepsProps): ReactElement {
  const activeIndex = steps.findIndex((step) => step.id === activeId)

  return (
    <Stepper
      component="nav"
      orientation="vertical"
      nonLinear
      aria-label={label}
      data-ui-stepper
      activeStep={activeIndex}
    >
      {steps.map((step) => {
        const isCurrent = step.id === activeId
        const currentAttribute = isCurrent ? 'step' : undefined

        return (
          <Step key={step.id} completed={step.completed} active={isCurrent}>
            <StepButton
              data-building-project-step={step.id}
              data-mui-component="StepButton"
              aria-current={currentAttribute}
            >
              {step.label}
            </StepButton>
          </Step>
        )
      })}
    </Stepper>
  )
}
