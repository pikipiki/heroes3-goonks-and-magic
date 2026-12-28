import { CreaturePrice } from '../../../components/recruitment/CreaturePrice/CreaturePrice'
import { HallActions } from '../../../components/recruitment/HallActions/HallActions'
import { HallFeature } from '../../../components/recruitment/HallFeature/HallFeature'
import { QuantityStepper } from '../../../components/recruitment/QuantityStepper/QuantityStepper'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { HallOfferContainerProps } from './HallOfferContainer.types'

export function HallOfferContainer({
  offer: { unitId, name, locked, price, stats, quantity, purchase },
  canRecruitAll,
  actions,
  pricesOf,
}: HallOfferContainerProps): ReactNode {
  const translate = useTranslation()

  return (
    <Box
      component="section"
      className="hall-detail"
      aria-label={translate('recruitment.selection')}
      data-unit={unitId}
      data-locked={locked}
    >
      <Box className="hall-purchase-context">
        <HallFeature
          name={name}
          priceHeading={price.heading}
          priceLabel={price.label}
          price={
            <CreaturePrice prices={pricesOf(price.cost, price.quantity)} />
          }
          stats={stats}
        />
        <QuantityStepper
          quantity={quantity}
          label={translate('recruitment.quantity')}
          lessLabel={translate('recruitment.less')}
          moreLabel={translate('recruitment.more')}
          maxLabel={translate('recruitment.max')}
          onChange={actions.changeAmount}
          onType={actions.typeAmount}
          onLeave={actions.leaveAmount}
        />
      </Box>
      <HallActions
        purchase={purchase}
        detailsLabel={translate('recruitment.details')}
        recruitAllLabel={translate('recruitment.recruitAll')}
        canRecruitAll={canRecruitAll}
        onPurchase={actions.purchase}
        onUnlock={actions.unlock}
        onInspect={() => actions.inspect(unitId)}
        onRecruitAll={actions.recruitAll}
      />
    </Box>
  )
}
