import { DialogHeader } from '../../../components/layout/DialogHeader/DialogHeader'
import { MithrilOffer } from '../../../components/mithril/MithrilOffer/MithrilOffer'
import { MithrilPrices } from '../../../components/mithril/MithrilPrices/MithrilPrices'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box, Typography } from '../../../components/material/components.mjs'
import { mithrilView } from '../../../utils/mithrilView'
import type { ReactNode } from 'react'
import type { MithrilContainerProps } from './MithrilContainer.types'

const TITLE_ID = 'mithril-title'
const CLOSE_ATTRIBUTES = { 'data-mithril-close': true }

export function MithrilContainer({
  state,
  actions,
}: MithrilContainerProps): ReactNode {
  const translate = useTranslation()
  const session = useSource(state)
  const { total, hasInformation, prices, offers } = mithrilView(
    session,
    translate,
  )
  const amount = (
    <Typography component="p" variant="body2">
      {total}
    </Typography>
  )

  return (
    <>
      <DialogHeader
        title={translate('mithril.title')}
        titleId={TITLE_ID}
        closeLabel={translate('common.close')}
        closeAttributes={CLOSE_ATTRIBUTES}
        onClose={actions.close}
      />
      <Box className="mithril-content">
        {hasInformation ? (
          <Box component="section" className="mithril-information">
            {amount}
            {prices && (
              <MithrilPrices
                prices={prices}
                isOpen={session.pricesOpen}
                onToggle={actions.togglePrices}
              />
            )}
          </Box>
        ) : (
          amount
        )}
        {offers && (
          <Box className="mithril-offers">
            {offers.map((view) => (
              <MithrilOffer
                key={view.offer.id}
                view={view}
                terrainLabel={translate('mithril.terrain')}
                onSelectTerrain={(terrain) =>
                  actions.selectTerrain(view.offer.id, Number(terrain))
                }
                onPurchase={() => actions.purchase(view.offer)}
              />
            ))}
          </Box>
        )}
        {offers?.length === 0 && (
          <Typography component="p" variant="body2">
            {translate('mithril.none')}
          </Typography>
        )}
      </Box>
    </>
  )
}
