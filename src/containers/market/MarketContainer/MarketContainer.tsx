import { marketOrders } from '../../../browser/engine/town-orders.mjs'
import { RailHeader } from '../../../components/layout/RailHeader/RailHeader'
import { GamePicture } from '../../../components/media/GamePicture/GamePicture'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { useScreenServices } from '../../../providers/ScreenServicesProvider/ScreenServicesProvider'
import { Button } from '../../../components/material/components.mjs'
import { ExchangeContainer } from '../ExchangeContainer/ExchangeContainer'
import { LoanBankContainer } from '../LoanBankContainer/LoanBankContainer'
import type { ReactNode } from 'react'
import type { MarketContainerProps } from './MarketContainer.types'

const TITLE_ID = 'market-title'
const TITLE_PICTURE = './web/h3-theme/resource-gold.png'

export function MarketContainer({
  state,
  actions,
  sections,
  pictureOf,
  showClassic,
}: MarketContainerProps): ReactNode {
  const { send } = useScreenServices()
  const translate = useTranslation()
  const { market, draft, bankOpen } = useSource(state)
  const { loanBank } = market

  if (bankOpen && loanBank) {
    return (
      <LoanBankContainer
        titleId={TITLE_ID}
        market={market}
        bank={loanBank}
        onReturn={() => actions.showBank(false)}
      />
    )
  }

  return (
    <>
      <RailHeader
        className="market-header"
        title={translate('market.title')}
        titleId={TITLE_ID}
        picture={<GamePicture source={TITLE_PICTURE} />}
        closeLabel={translate('common.close')}
        onClose={() => marketOrders.close(send)}
        action={
          loanBank && (
            <Button
              type="button"
              className="ui-button"
              data-ui-variant="tonal"
              onClick={() => actions.showBank(true)}
            >
              {translate('loanBank.title')}
            </Button>
          )
        }
      />
      <ExchangeContainer
        screen={{ market, draft }}
        actions={actions}
        sections={sections}
        pictureOf={pictureOf}
        showClassic={showClassic}
      />
    </>
  )
}
