import { Button, Paper } from '../../ui/components.mjs'
import { RecruitVariantCaption } from '../../components/creature/RecruitVariantCaption/RecruitVariantCaption'
import { RecruitStockSummary } from '../../components/creature/RecruitStockSummary/RecruitStockSummary'
import { renderScreen } from '../../ui/runtime.mjs'

import type { ReactNode } from 'react'
import type { RecruitVariantChoice } from '../../components/creature/RecruitVariantCaption/RecruitVariantCaption.types'
import type { RecruitStockSummaryProps } from '../../components/creature/RecruitStockSummary/RecruitStockSummary.types'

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
