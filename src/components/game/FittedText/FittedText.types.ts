import type { SxProps, Theme } from '@mui/material/styles'
import type { TypographyProps } from '@mui/material/Typography'

export interface FittedTextProps extends Omit<TypographyProps<'span'>, 'sx'> {
  readonly maxFont?: number
  readonly minFont?: number
  readonly sx?: Exclude<SxProps<Theme>, readonly unknown[]> | false | undefined
}
