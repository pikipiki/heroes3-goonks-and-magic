import { LotStepper } from '../../../components/market/LotStepper/LotStepper'
import { ResourceChoices } from '../../../components/market/ResourceChoices/ResourceChoices'
import { TradeTotal } from '../../../components/market/TradeTotal/TradeTotal'
import { useLanguage } from '../../../hooks/useLanguage'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box, Button } from '../../../components/material/components.mjs'
import { marketView } from '../../../utils/marketView'
import type { ReactNode } from 'react'
import type { ExchangeContainerProps } from './ExchangeContainer.types'

export function ExchangeContainer({
  screen,
  actions,
  sections,
  pictureOf,
  showClassic,
}: ExchangeContainerProps): ReactNode {
  const translate = useTranslation()
  const view = marketView(screen, useLanguage(), pictureOf)

  return (
    <>
      <Box className="market-sides">
        <ResourceChoices
          side="give"
          title={translate('market.give')}
          tiles={view.give}
          attach={sections.give}
          onChoose={(resourceId) => actions.choose('give', resourceId)}
        />
        <ResourceChoices
          side="receive"
          title={translate('market.receive')}
          tiles={view.receive}
          attach={sections.receive}
          onChoose={(resourceId) => actions.choose('receive', resourceId)}
        />
      </Box>
      <Box component="section" className="market-deal">
        <TradeTotal
          label={translate('market.total')}
          total={view.total}
          message={translate(view.message)}
        />
        <Box className="market-order">
          <LotStepper
            choice={view.choice}
            label={translate('market.lots')}
            lessLabel={translate('market.lessLots')}
            moreLabel={translate('market.moreLots')}
            maxLabel={translate('market.max')}
            onChange={actions.changeLots}
            onType={actions.typeLots}
            onLeave={actions.leaveLots}
          />
        </Box>
        <Box component="footer" className="market-view-actions ui-action-dock">
          <Button
            type="button"
            className="ui-button"
            data-market="classic"
            data-ui-variant="tonal"
            onClick={showClassic}
          >
            {translate('market.classic')}
          </Button>
          <Button
            type="button"
            variant="contained"
            className="primary ui-button"
            data-market="trade"
            data-ui-variant="filled"
            aria-busy={view.waiting}
            disabled={!view.canTrade}
            onClick={actions.trade}
          >
            {translate(view.tradeLabel)}
          </Button>
        </Box>
      </Box>
    </>
  )
}
