import { useId, useRef } from 'react'
import { Box, Button } from '../../../components/material/components.mjs'
import { keepFocus } from '../../../utils/keepFocus'
import { SetupSetting } from '../SetupSetting/SetupSetting'
import type { MouseEvent, ReactNode } from 'react'
import type { CounterSettingProps } from './CounterSetting.types'

export function CounterSetting({
  name,
  title,
  unit,
  lessLabel,
  moreLabel,
  value,
  lowest,
  highest,
  disabled = false,
  onChange,
}: CounterSettingProps): ReactNode {
  const titleId = useId()
  const setting = useRef<HTMLElement>(null)

  function change(
    { currentTarget }: MouseEvent<HTMLButtonElement>,
    next: number,
  ): void {
    onChange(next)
    keepFocus(currentTarget, setting.current)
  }

  return (
    <SetupSetting
      control="counter"
      name={name}
      title={title}
      titleId={titleId}
      settingRef={setting}
    >
      <Box className="lobby-counter">
        <Button
          type="button"
          className="ui-button"
          data-ui-variant="tonal"
          aria-label={lessLabel}
          disabled={disabled || value <= lowest}
          onClick={(event) => change(event, value - 1)}
        >
          −
        </Button>
        <Box component="output" aria-live="polite">
          <Box component="strong">{value}</Box>
          <Box component="span">{unit}</Box>
        </Box>
        <Button
          type="button"
          className="ui-button"
          data-ui-variant="tonal"
          aria-label={moreLabel}
          disabled={disabled || value >= highest}
          onClick={(event) => change(event, value + 1)}
        >
          +
        </Button>
      </Box>
    </SetupSetting>
  )
}
