import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { ResourcePricesProps } from './ResourcePrices.types'

export function ResourcePrices({
  prices,
  freeLabel,
}: ResourcePricesProps): ReactNode {
  if (prices.length === 0) {
    return freeLabel
  }

  return prices.map(({ name, picture, amount }) => (
    <Box
      key={name}
      component="span"
      className="creature-price ui-resource-cost"
    >
      {picture ? <Box component="img" src={picture} alt={name} /> : name}{' '}
      <Box component="strong">{amount}</Box>
    </Box>
  ))
}
