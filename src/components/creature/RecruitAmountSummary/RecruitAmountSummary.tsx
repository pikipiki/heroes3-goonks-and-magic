import { Box } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type {
  RecruitAmountPrice,
  RecruitAmountSummaryProps,
} from './RecruitAmountSummary.types'

function renderPrice(price: RecruitAmountPrice): ReactElement {
  return (
    <span
      key={price.resourceKey}
      className="creature-price"
      data-total-resource={price.resourceKey}
    >
      {price.iconSource !== undefined ? (
        <Box
          component="img"
          src={price.iconSource}
          alt={price.resourceLabel}
          width={16}
          height={16}
        />
      ) : (
        <span>{price.resourceLabel}</span>
      )}
      <span>{price.quantityLabel}</span>
    </span>
  )
}

export function RecruitAmountSummary({
  totalLabel,
  freeLabel,
  loadingLabel,
  unavailableLabel,
  prices,
}: RecruitAmountSummaryProps): ReactElement {
  if (loadingLabel !== undefined) {
    return <>{loadingLabel}</>
  }

  return (
    <>
      <span className="recruit-total-label">{totalLabel}</span>
      {prices.length === 0 ? freeLabel : prices.map(renderPrice)}
      {unavailableLabel !== undefined && (
        <span className="recruit-unavailable">{unavailableLabel}</span>
      )}
    </>
  )
}
