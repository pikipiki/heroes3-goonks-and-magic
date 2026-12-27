import { Button, Paper } from '../../ui/components.mjs'
import { RecruitAmountSummary } from '../../components/creature/RecruitAmountSummary/RecruitAmountSummary'
import { RecruitVariantCaption } from '../../components/creature/RecruitVariantCaption/RecruitVariantCaption'
import { RecruitStockSummary } from '../../components/creature/RecruitStockSummary/RecruitStockSummary'
import { PurchaseRecruitCalendar } from '../../components/town/PurchaseRecruitCalendar/PurchaseRecruitCalendar'
import { PurchaseResourceItem } from '../../components/town/PurchaseResourceItem/PurchaseResourceItem'
import { renderScreen } from '../../ui/runtime.mjs'

import type { RecruitAmountSummaryProps } from '../../components/creature/RecruitAmountSummary/RecruitAmountSummary.types'
import type { PurchaseRecruitCalendarProps } from '../../components/town/PurchaseRecruitCalendar/PurchaseRecruitCalendar.types'
import type { PurchaseResourceItemProps } from '../../components/town/PurchaseResourceItem/PurchaseResourceItem.types'
import type { ReactNode } from 'react'
import type { RecruitVariantChoice } from '../../components/creature/RecruitVariantCaption/RecruitVariantCaption.types'
import type { RecruitStockSummaryProps } from '../../components/creature/RecruitStockSummary/RecruitStockSummary.types'

export function showRecruitAmountSummary(
  host: Element,
  props: RecruitAmountSummaryProps,
): void {
  renderScreen(host, <RecruitAmountSummary {...props} />)
}

export function showRecruitEconomy(
  host: Element,
  props: RecruitStockSummaryProps,
): void {
  renderScreen(
    host,
    <>
      <RecruitStockSummary {...props} />
      <Paper
        component="article"
        variant="outlined"
        className="featured-price"
      />
    </>,
  )
}

export function showPurchaseResources(
  host: Element,
  resources: readonly PurchaseResourceItemProps[],
): void {
  const resourceItems = resources.map((resource) => (
    <PurchaseResourceItem key={resource.resourceKey} {...resource} />
  ))
  renderScreen(host, <>{resourceItems}</>)
}

export function showPurchaseRecruitCalendar(
  host: Element,
  props: PurchaseRecruitCalendarProps,
): void {
  renderScreen(host, <PurchaseRecruitCalendar {...props} />)
}

function renderRecruitVariantChoice({
  index,
  selected,
  portraitId,
  portraitKey,
  portraitLabel,
  portraitEdge,
  creatureName,
  rankLabel,
}: RecruitVariantChoice): ReactNode {
  return (
    <Button
      key={index}
      type="button"
      variant="outlined"
      data-mui-component="Button"
      data-variant={index}
      aria-pressed={selected}
    >
      <canvas
        className="unit-portrait"
        width={portraitEdge}
        height={portraitEdge}
        data-creature-portrait={portraitId}
        data-creature-key={portraitKey}
        role="img"
        aria-label={portraitLabel}
      />
      <RecruitVariantCaption
        creatureName={creatureName}
        rankLabel={rankLabel}
      />
    </Button>
  )
}

export function showRecruitVariants(
  host: Element,
  choices: readonly RecruitVariantChoice[],
): void {
  const variants = choices.map(renderRecruitVariantChoice)
  renderScreen(host, <>{variants}</>)
}
