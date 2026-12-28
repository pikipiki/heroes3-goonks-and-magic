import {
  Box,
  Button,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { MithrilPricesProps } from './MithrilPrices.types'

const LIST_ID = 'mithril-price-list'

export function MithrilPrices({
  prices,
  isOpen,
  onToggle,
}: MithrilPricesProps): ReactNode {
  return (
    <>
      <Button
        type="button"
        variant="outlined"
        className="ui-button"
        data-ui-variant="tonal"
        data-mithril-prices
        aria-expanded={isOpen}
        aria-controls={isOpen ? LIST_ID : undefined}
        onClick={onToggle}
      >
        {prices.title}
      </Button>
      {isOpen && (
        <Box component="section" id={LIST_ID}>
          <Typography component="h3" variant="h3">
            {prices.title}
          </Typography>
          <Typography component="p" variant="body2">
            {prices.help}
          </Typography>
          <Box component="ol">
            {prices.rows.map((price) => (
              <Box component="li" key={price}>
                {price}
              </Box>
            ))}
          </Box>
        </Box>
      )}
    </>
  )
}
