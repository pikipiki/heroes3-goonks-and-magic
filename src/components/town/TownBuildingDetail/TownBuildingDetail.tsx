import { Box, Typography } from '../../../components/material/components.mjs'
import { CreaturePortrait } from '../../creature/CreaturePortrait/CreaturePortrait'
import { TownBuildingEffect } from '../TownBuildingEffect/TownBuildingEffect'
import { TownBuildingPrerequisite } from '../TownBuildingPrerequisite/TownBuildingPrerequisite'

import type { ReactNode } from 'react'
import type { TownBuildingDetailProps } from './TownBuildingDetail.types'

function showEffects(effects: readonly string[], heading: string): ReactNode {
  if (effects.length > 1) {
    return (
      <>
        <Typography component="h4" variant="h3">
          {heading}
        </Typography>
        <ul>
          {effects.map((effect) => (
            <li key={effect}>{effect}</li>
          ))}
        </ul>
      </>
    )
  }

  const [effect] = effects

  return effect ? <TownBuildingEffect description={effect} /> : null
}

function showBenefit(
  benefit: TownBuildingDetailProps['benefit'],
  paintCanvas: TownBuildingDetailProps['paintCanvas'],
): ReactNode {
  if (!benefit) {
    return null
  }

  if (benefit.kind === 'growth') {
    return (
      <strong>
        <span>{benefit.label}</span> {benefit.amount}
      </strong>
    )
  }

  return (
    <Box className="building-benefit-creature">
      <CreaturePortrait portrait={benefit.portrait} paintCanvas={paintCanvas} />
      <Box>
        <strong>{benefit.name}</strong>
        <TownBuildingEffect description={benefit.label} />
      </Box>
    </Box>
  )
}

function showBlocker(blocker: TownBuildingDetailProps['blocker']): ReactNode {
  if (!blocker) {
    return null
  }

  const { kind, instruction, buildingName } = blocker
  if (kind === 'prerequisite') {
    return (
      <TownBuildingPrerequisite
        instruction={instruction}
        buildingName={buildingName}
      />
    )
  }

  return (
    <Typography component="p" variant="body2" className="building-reason">
      {instruction}
    </Typography>
  )
}

export function TownBuildingDetail({
  title,
  artworkUrl,
  effects,
  effectsHeading,
  benefit,
  benefitHeading,
  blocker,
  paintCanvas,
}: TownBuildingDetailProps): ReactNode {
  const artwork = artworkUrl ? (
    <img className="building-card-image" src={artworkUrl} alt="" />
  ) : (
    <span className="building-card-image" />
  )
  const effectsContent = showEffects(effects, effectsHeading)

  return (
    <>
      {artwork}
      <Box>
        <Typography component="h3" variant="h3" tabIndex={-1}>
          {title}
        </Typography>
        {benefitHeading ? (
          <Box component="section" className="building-benefit">
            <Typography component="h4" variant="h3">
              {benefitHeading}
            </Typography>
            {showBenefit(benefit, paintCanvas)}
            {effectsContent}
          </Box>
        ) : (
          effectsContent
        )}
        {showBlocker(blocker)}
      </Box>
    </>
  )
}
