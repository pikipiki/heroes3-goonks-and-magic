import {
  Stack,
  Typography,
  Avatar,
  LinearProgress,
} from '../../../components/material/components.mjs'
import { StatGrid } from '../heroes-kit.mts'
import { useGameMessage, Heading } from '../shared.js'
import type { ReactElement } from 'react'
import type { HeroIdentityCardProps } from './HeroIdentityCard.types'

export function HeroIdentityCard({
  hero,
}: HeroIdentityCardProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Stack data-game-component="hero" sx={{ gap: 1.5 }}>
      <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center' }}>
        <Avatar
          variant="square"
          src={hero.portrait}
          alt=""
          sx={{ width: 56, height: 64 }}
        >
          {hero.name?.slice(0, 1)}
        </Avatar>
        <Stack sx={{ minWidth: 0 }}>
          <Heading>{hero.name}</Heading>
          <Typography variant="body2">
            {hero.className} · {translate('mageGuild.level')} {hero.level}
          </Typography>
          <Typography variant="body2">{hero.specialty}</Typography>
        </Stack>
      </Stack>
      {hero.stats && hero.stats.length > 0 && <StatGrid stats={hero.stats} />}
      <Stack direction="row" sx={{ gap: 2, flexWrap: 'wrap' }}>
        {hero.mana != null && (
          <Typography variant="body2">
            {translate('gameComponents.mana')} {hero.mana}
            {hero.maxMana != null && '/' + hero.maxMana}
          </Typography>
        )}
        {hero.experience != null && (
          <Typography variant="body2">
            {hero.experience} {translate('gameComponents.xp')}
          </Typography>
        )}
      </Stack>
      {hero.experienceProgress != null && (
        <LinearProgress
          variant="determinate"
          value={Math.max(0, Math.min(100, hero.experienceProgress))}
          aria-label={translate('gameComponents.heroProgress')}
        />
      )}
    </Stack>
  )
}
