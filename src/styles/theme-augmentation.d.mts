import type { CSSProperties } from 'react'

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
