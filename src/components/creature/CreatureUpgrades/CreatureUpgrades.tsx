import {
  Box,
  Paper,
  Typography,
} from '../../../components/material/components.mjs'
import { CreaturePortrait } from '../CreaturePortrait/CreaturePortrait'
import { CreatureUpgradeButton } from '../CreatureUpgradeButton/CreatureUpgradeButton'

import type { ReactElement } from 'react'
import type { ResourcePrice } from '../../../browser/resource-prices.types.mjs'
import type { CreatureUpgradesProps } from './CreatureUpgrades.types'

function renderPrice({ name, picture, amount }: ResourcePrice): ReactElement {
  return (
    <span key={name} className="creature-price">
      {picture ? <img src={picture} alt={name} /> : <span>{name}</span>}
      <span>{amount}</span>
    </span>
  )
}

export function CreatureUpgrades({
  heading,
  totalCost,
  options,
  paintCanvas,
}: CreatureUpgradesProps): ReactElement {
  const count = String(options.length)

  return (
    <>
      <Typography component="h3" variant="h3">
        {heading}
      </Typography>
      <Box className="upgrade-options" sx={{ '--upgrade-count': count }}>
        {options.map(
          ({
            identifier,
            unitLabel,
            accessibleLabel,
            caption,
            unavailable,
            portrait,
            prices,
          }) => (
            <Paper
              component="article"
              className="creature-upgrade"
              key={identifier}
              variant="outlined"
            >
              <div className="upgrade-creature">
                <CreaturePortrait
                  portrait={portrait}
                  paintCanvas={paintCanvas}
                />
                <strong>{unitLabel}</strong>
              </div>
              <div className="upgrade-price">
                <span>{totalCost}</span>
                {prices.map(renderPrice)}
              </div>
              <CreatureUpgradeButton
                identifier={identifier}
                accessibleLabel={accessibleLabel}
                caption={caption}
                unavailable={unavailable}
              />
            </Paper>
          ),
        )}
      </Box>
    </>
  )
}
