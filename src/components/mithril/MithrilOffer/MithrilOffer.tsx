import {
  Button,
  Paper,
  Typography,
} from '../../../components/material/components.mjs'
import { SelectSetting } from '../../setup/SelectSetting/SelectSetting'
import type { ReactNode } from 'react'
import type { MithrilOfferProps } from './MithrilOffer.types'

export function MithrilOffer({
  view,
  terrainLabel,
  onSelectTerrain,
  onPurchase,
}: MithrilOfferProps): ReactNode {
  const { offer, terrain, status } = view

  return (
    <Paper component="article" variant="outlined">
      <Typography component="h3" variant="h3">
        {offer.name} <small>{view.place}</small>
      </Typography>
      {[view.effect, ...view.details].map((detail) => (
        <Typography component="p" variant="body2" key={detail}>
          {detail}
        </Typography>
      ))}
      {terrain && (
        <SelectSetting
          label={terrainLabel}
          value={terrain.value}
          choices={terrain.choices}
          disabled={view.isLocked}
          onChange={onSelectTerrain}
        />
      )}
      {status ? (
        <Typography component="p" variant="body2">
          {status}
        </Typography>
      ) : (
        <Button
          type="button"
          variant="outlined"
          className="ui-button"
          data-ui-variant="tonal"
          data-mithril-buy={offer.id}
          data-mithril-choice={offer.choice}
          disabled={!view.canPurchase}
          onClick={onPurchase}
        >
          {view.purchaseLabel}
        </Button>
      )}
    </Paper>
  )
}
