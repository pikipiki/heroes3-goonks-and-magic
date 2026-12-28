import {
  Box,
  Button,
  Typography,
} from '../../../components/material/components.mjs'
import { TownBuildingCost } from '../TownBuildingCost/TownBuildingCost'
import type { ReactElement } from 'react'
import type {
  TownBuildingConstructionProps,
  TownBuildingImprovementProps,
  TownBuildingPriceProps,
} from './TownBuildingPrice.types'

function ConstructionPrice({
  label,
  rows,
}: TownBuildingConstructionProps): ReactElement {
  return (
    <Box component="div" className="building-price" aria-label={label}>
      <small>{label}</small>
      <TownBuildingCost rows={rows} />
    </Box>
  )
}

function ImprovementPrice({
  actionLabel,
  disabled,
  label,
  resultLabel,
  rows,
}: TownBuildingImprovementProps): ReactElement {
  return (
    <Box component="section" className="building-price">
      <Typography component="h4" variant="h3">
        {label}
      </Typography>
      <Typography component="p" variant="body2">
        {resultLabel}
      </Typography>
      <TownBuildingCost rows={rows} />
      <Button
        type="button"
        className="primary"
        variant="contained"
        data-mui-component="Button"
        data-building-improve
        disabled={disabled}
      >
        {actionLabel}
      </Button>
    </Box>
  )
}

export default function TownBuildingPrice(
  props: TownBuildingPriceProps,
): ReactElement {
  if (props.kind === 'construction') {
    return <ConstructionPrice {...props} />
  }

  return <ImprovementPrice {...props} />
}
