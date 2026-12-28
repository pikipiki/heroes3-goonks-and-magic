import {
  IconButton,
  Typography,
} from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type { ExchangeToolbarProps } from './ExchangeToolbar.types'

export function ExchangeToolbar(props: ExchangeToolbarProps): ReactElement {
  const { title, close } = props

  return (
    <>
      <Typography component="h2" variant="h2">
        {title}
      </Typography>
      {close ? (
        <IconButton
          type="button"
          aria-label={close.label}
          disabled={close.disabled}
          data-mui-component="IconButton"
          data-exchange-close
          data-exchange-focus="close"
        >
          ×
        </IconButton>
      ) : null}
    </>
  )
}
