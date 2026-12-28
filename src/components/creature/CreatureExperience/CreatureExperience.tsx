import {
  Box,
  LinearProgress,
  Rating,
  Typography,
} from '../../../components/material/components.mjs'
import { CreatureStats } from '../CreatureStats/CreatureStats'
import { AbilityLines } from '../RecruitNarrative/RecruitNarrative'

import type { ReactElement } from 'react'
import type { CreatureExperienceProps } from './CreatureExperience.types'

const FILLED_RANK = <span aria-hidden="true">◆</span>
const EMPTY_RANK = <span aria-hidden="true">◇</span>

export function CreatureExperience({
  stats,
  sectionLabel,
  rankLabel,
  rank,
  maximumRank,
  experienceText,
  progress,
  bonusesLabel,
  bonuses,
  hasPreview,
}: CreatureExperienceProps): ReactElement {
  const rating = Math.max(0, Math.min(maximumRank, rank))

  return (
    <>
      <Box className="creature-facts">
        {stats !== null && <CreatureStats rows={stats} />}
        <Box
          component="section"
          className="creature-abilities creature-experience"
          data-creature-experience
          aria-label={sectionLabel}
        >
          <Typography
            component="p"
            variant="body2"
            className="creature-rank__head"
          >
            <strong>{rankLabel}</strong>
            <span className="creature-rank__xp-text">{experienceText}</span>
            {progress !== null && (
              <LinearProgress
                className="creature-rank__xp"
                aria-label={progress.label}
                variant="determinate"
                value={progress.percent}
              />
            )}
          </Typography>
          <Rating
            data-ui-rating
            data-value={rank}
            data-max={maximumRank}
            aria-label={rankLabel}
            value={rating}
            max={maximumRank}
            readOnly
            size="small"
            icon={FILLED_RANK}
            emptyIcon={EMPTY_RANK}
          />
          {bonuses.length > 0 && (
            <>
              <Typography component="p" variant="body2">
                {bonusesLabel}
              </Typography>
              <AbilityLines lines={bonuses} />
            </>
          )}
          {hasPreview && (
            <Box className="creature-rank__host" data-rank-preview-host />
          )}
        </Box>
      </Box>
      {hasPreview && <Box className="creature-inspection__chart" />}
    </>
  )
}
