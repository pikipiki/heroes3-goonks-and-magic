import { useId, useRef } from 'react'
import { Typography } from '../../../components/material/components.mjs'
import { keepFocus } from '../../../utils/keepFocus'
import { RadioChoices } from '../RadioChoices/RadioChoices'
import { SetupSetting } from '../SetupSetting/SetupSetting'
import type { ReactNode } from 'react'
import type { RadioSettingProps } from './RadioSetting.types'

export function RadioSetting({
  name,
  title,
  choices,
  value,
  help,
  busy = false,
  disabled = false,
  onChoose,
}: RadioSettingProps): ReactNode {
  const titleId = useId()
  const setting = useRef<HTMLElement>(null)

  function choose(chosen: number, control: HTMLInputElement): void {
    onChoose(chosen)
    keepFocus(control, setting.current)
  }

  return (
    <SetupSetting
      control="radios"
      name={name}
      title={title}
      titleId={titleId}
      busy={busy}
      settingRef={setting}
    >
      <RadioChoices
        className="lobby-choice-radios"
        labelledBy={titleId}
        choices={choices}
        value={value}
        disabled={disabled}
        onChoose={choose}
      />
      {help !== undefined && (
        <Typography component="p" variant="body2" className="lobby-choice-help">
          {help}
        </Typography>
      )}
    </SetupSetting>
  )
}
