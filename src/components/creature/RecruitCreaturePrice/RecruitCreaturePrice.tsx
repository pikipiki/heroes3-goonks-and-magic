import { Box } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type { RecruitCreaturePriceProps } from './RecruitCreaturePrice.types'

export function RecruitCreaturePrice({
  label,
  prices,
}: RecruitCreaturePriceProps): ReactElement {
  return (
    <>
      <span>{label}</span>
      {prices.map((price) => (
        <Box className="creature-price" component="span" key={price.name}>
          {price.picture ? (
            <Box alt={price.name} component="img" src={price.picture} />
          ) : (
            <span>{price.name}</span>
          )}
          <span>{price.amount}</span>
        </Box>
      ))}
    </>
  )
}
