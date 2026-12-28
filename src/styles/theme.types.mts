import type { CSSProperties } from 'react'
import type { Theme } from '@mui/material/styles'

declare module '@mui/material/styles' {
  interface TypographyVariants {
    creatureCard: CSSProperties
    resource: CSSProperties
    resourceValue: CSSProperties
  }

  interface TypographyVariantsOptions {
    creatureCard?: CSSProperties
    resource?: CSSProperties
    resourceValue?: CSSProperties
  }
}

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
