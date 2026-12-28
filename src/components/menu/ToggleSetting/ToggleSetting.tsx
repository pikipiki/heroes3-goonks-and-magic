import { useId } from 'react'
import {
  Box,
  Checkbox,
  FormControlLabel,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { ToggleSettingProps } from './ToggleSetting.types'

const PICTURE_SIZE = 36

export function ToggleSetting({
  label,
  help,
  picture,
  checked,
  disabled = false,
  onChange,
}: ToggleSettingProps): ReactNode {
  const helpId = useId()

  return (
    <>
      <FormControlLabel
        className="setting-toggle"
        checked={checked}
        disabled={disabled}
        control={
          <Checkbox slotProps={{ input: { 'aria-describedby': helpId } }} />
        }
        label={
          <Box component="span">
            {picture !== undefined && (
              <Box
                component="img"
                className="setting-icon"
                width={PICTURE_SIZE}
                height={PICTURE_SIZE}
                src={picture}
                alt=""
                aria-hidden
              />
            )}
            <Box component="span">{label}</Box>
          </Box>
        }
        onChange={(_event, isChecked) => onChange(isChecked)}
      />
      <Typography component="p" variant="body2" id={helpId}>
        {help}
      </Typography>
    </>
  )
}
