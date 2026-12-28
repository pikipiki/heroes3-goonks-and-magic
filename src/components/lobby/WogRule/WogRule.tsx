import { useId, useRef } from 'react'
import { Box, Typography } from '../../../components/material/components.mjs'
import { keepFocus } from '../../../utils/keepFocus'
import { RadioChoices } from '../../setup/RadioChoices/RadioChoices'
import type { ReactNode } from 'react'
import type { WogRuleProps } from './WogRule.types'

const NOT_IN_TAB_ORDER = -1

export function WogRule({
  title,
  help,
  choices,
  value,
  disabled,
  onChoose,
}: WogRuleProps): ReactNode {
  const titleId = useId()
  const legend = useRef<HTMLElement>(null)

  function choose(chosen: number, control: HTMLInputElement): void {
    onChoose(chosen)
    keepFocus(control, legend.current)
  }

  return (
    <Box component="fieldset" disabled={disabled}>
      <Box
        component="legend"
        ref={legend}
        id={titleId}
        tabIndex={NOT_IN_TAB_ORDER}
      >
        {title}
      </Box>
      <Typography component="p" variant="body2" className="lobby-help">
        {help}
      </Typography>
      <RadioChoices
        className="wog-rule-choices"
        labelledBy={titleId}
        choices={choices}
        value={value}
        disabled={disabled}
        onChoose={choose}
      />
    </Box>
  )
}
