import {
  Checkbox,
  FormControlLabel,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { CheckboxSettingProps } from './CheckboxSetting.types'

export function CheckboxSetting({
  label,
  checked,
  disabled = false,
  onChange,
}: CheckboxSettingProps): ReactNode {
  return (
    <FormControlLabel
      className="lobby-checkbox"
      checked={checked}
      disabled={disabled}
      control={<Checkbox />}
      label={label}
      onChange={(_event, isChecked) => onChange(isChecked)}
    />
  )
}
