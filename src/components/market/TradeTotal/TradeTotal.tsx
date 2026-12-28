import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { TradePartProps, TradeTotalProps } from './TradeTotal.types'

const PICTURE_WIDTH = 26
const PICTURE_HEIGHT = 24

function PartOfTrade({
  part: { name, picture, amount },
}: TradePartProps): ReactNode {
  return (
    <Box component="span" className="market-total-resource">
      <Box component="strong" className="market-total-value">
        {amount}
      </Box>
      {picture ? (
        <img
          src={picture}
          alt={name}
          title={name}
          width={PICTURE_WIDTH}
          height={PICTURE_HEIGHT}
        />
      ) : (
        <Box component="span">{name}</Box>
      )}
    </Box>
  )
}

export function TradeTotal({
  label,
  total,
  message,
}: TradeTotalProps): ReactNode {
  if (!total) {
    return (
      <Box className="market-total" role="status" aria-live="polite">
        {message}
      </Box>
    )
  }

  const { give, receive } = total

  return (
    <Box
      className="market-total"
      role="status"
      aria-live="polite"
      data-trade="true"
      aria-label={`${label}: ${give.amount} ${give.name} → ${receive.amount} ${receive.name}`}
    >
      <PartOfTrade part={give} />
      <Box component="span" aria-hidden>
        →
      </Box>
      <PartOfTrade part={receive} />
    </Box>
  )
}
