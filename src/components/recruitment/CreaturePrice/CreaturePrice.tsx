import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { CreaturePriceProps } from './CreaturePrice.types'

export function CreaturePrice({ prices }: CreaturePriceProps): ReactNode {
  return prices.map(({ name, picture, amount }) => (
    <Box key={name} component="span" className="creature-price">
      {picture ? (
        <Box component="img" src={picture} alt={name} />
      ) : (
        <Box component="span">{name}</Box>
      )}
      <Box component="span">{amount}</Box>
    </Box>
  ))
}
