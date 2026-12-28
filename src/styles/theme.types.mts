import type { Theme } from '@mui/material/styles'
import type {} from './theme-augmentation.mjs'

export interface ThemeStyleContext {
  readonly theme: Theme
  readonly ownerState?: { readonly color?: string | undefined } | undefined
}

export type FontRole =
  | 'resource'
  | 'resourceValue'
  | 'h2'
  | 'h3'
  | 'caption'
  | 'button'
  | 'body1'
  | 'body2'
