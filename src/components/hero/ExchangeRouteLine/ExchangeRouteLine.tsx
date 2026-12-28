import { Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { ExchangeRouteLineProps } from './ExchangeRouteLine.types'

const SWAP_GLYPH = '⇄'
const TRANSFER_GLYPH = '→'

export function ExchangeRouteLine({
  sourceName,
  destinationName,
  direction,
  placeLabel,
}: ExchangeRouteLineProps): ReactNode {
  const glyph = direction === 'swap' ? SWAP_GLYPH : TRANSFER_GLYPH
  const place = placeLabel === undefined ? null : ` · ${placeLabel}`

  return (
    <Typography component="p" variant="body2" className="exchange-route">
      <span>{sourceName}</span> <span aria-hidden="true">{glyph}</span>{' '}
      <span>{destinationName}</span>
      {place}
    </Typography>
  )
}
