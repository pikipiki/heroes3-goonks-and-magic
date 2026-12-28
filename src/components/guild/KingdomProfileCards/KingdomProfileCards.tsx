import {
  Box,
  Paper,
  Typography,
} from '../../../components/material/components.mjs'
import { CreaturePortrait } from '../../media/CreaturePortrait/CreaturePortrait'
import { HeroIcon } from '../../media/HeroIcon/HeroIcon'
import type { ReactNode } from 'react'
import type { HeroSkill } from '../../../utils/thievesGuildView.types'
import type { KingdomProfileCardsProps } from './KingdomProfileCards.types'

function SkillEntry({ name, code, value, icon }: HeroSkill): ReactNode {
  return (
    <Box>
      <Box component="dt" title={name} aria-label={name}>
        {icon !== undefined && (
          <Box component="span" aria-hidden="true">
            <HeroIcon icon={icon} label={name} />
          </Box>
        )}
        {` ${code}`}
      </Box>
      <Box component="dd">{value}</Box>
    </Box>
  )
}

export function KingdomProfileCards({
  profile,
  heroTitle,
  creatureTitle,
  personalityLabel,
  skillsLabel,
}: KingdomProfileCardsProps): ReactNode {
  const { hero, heroPortrait, creature, creatureId, personality } = profile

  return (
    <>
      <Paper
        component="article"
        variant="outlined"
        className="guild-profile-card"
      >
        <Typography component="h3" variant="h3">
          {heroTitle}
        </Typography>
        <Box className="guild-profile-identity">
          <HeroIcon icon={heroPortrait} label={hero} />
          <Box component="strong">{hero}</Box>
        </Box>
      </Paper>
      <Paper
        component="article"
        variant="outlined"
        className="guild-profile-card"
      >
        <Typography component="h3" variant="h3">
          {creatureTitle}
        </Typography>
        <Box className="guild-profile-identity">
          <CreaturePortrait creatureId={creatureId} label={creature} />
          <Box component="strong">{creature}</Box>
        </Box>
        <Typography component="p" variant="body2" className="guild-personality">
          <Box component="span">{personalityLabel}</Box>
          {` ${personality}`}
        </Typography>
      </Paper>
      <Box component="dl" className="ui-stat-grid" aria-label={skillsLabel}>
        {profile.skills.map((skill) => (
          <SkillEntry key={skill.code} {...skill} />
        ))}
      </Box>
    </>
  )
}
