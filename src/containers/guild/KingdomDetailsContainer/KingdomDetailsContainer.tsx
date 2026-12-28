import { KingdomField } from '../../../components/guild/KingdomField/KingdomField'
import { KingdomProfileCards } from '../../../components/guild/KingdomProfileCards/KingdomProfileCards'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box, Typography } from '../../../components/material/components.mjs'
import { guildKingdoms, kingdomProfile } from '../../../utils/thievesGuildView'
import type { ReactNode } from 'react'
import type { KingdomDetailsContainerProps } from './KingdomDetailsContainer.types'

export function KingdomDetailsContainer({
  screen,
  actions,
}: KingdomDetailsContainerProps): ReactNode {
  const translate = useTranslation()
  const profile = kingdomProfile(screen, translate)

  return (
    <>
      <KingdomField
        label={translate('thievesGuild.inspect')}
        kingdoms={guildKingdoms(screen.guild, translate)}
        color={screen.color}
        onChoose={actions.inspect}
      />
      <Box className="guild-profile">
        {profile ? (
          <KingdomProfileCards
            profile={profile}
            heroTitle={translate('thievesGuild.bestHero')}
            creatureTitle={translate('thievesGuild.strongestCreature')}
            personalityLabel={translate('thievesGuild.personality')}
            skillsLabel={translate('thievesGuild.heroSkills')}
          />
        ) : (
          <Typography component="p" variant="body2">
            {translate('thievesGuild.nothing')}
          </Typography>
        )}
      </Box>
    </>
  )
}
