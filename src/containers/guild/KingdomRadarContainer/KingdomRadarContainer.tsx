import { Fragment, useMemo } from 'react'
import { KingdomField } from '../../../components/guild/KingdomField/KingdomField'
import { RankingRadar } from '../../../components/guild/RankingRadar/RankingRadar'
import { useLanguage } from '../../../hooks/useLanguage'
import { useTranslation } from '../../../hooks/useTranslation'
import { readMessage } from '../../../i18n/messages'
import { Box, Typography } from '../../../components/material/components.mjs'
import { kingdomComparison } from '../../../utils/kingdomComparison'
import { guildKingdoms } from '../../../utils/thievesGuildView'
import type { ReactNode } from 'react'
import type { KingdomRadarContainerProps } from './KingdomRadarContainer.types'

const SUMMARY_ID = 'guild-radar-summary'
const SUMMARY_CLASS = 'guild-radar-summary'
const FACTS_CLASS = 'guild-radar-known-facts'
const SEPARATOR = ' / '

export function KingdomRadarContainer({
  screen,
  actions,
  drawRadar,
}: KingdomRadarContainerProps): ReactNode {
  const language = useLanguage()
  const translate = useTranslation()
  const choices = guildKingdoms(screen.guild, translate)
  const { kingdoms, status, facts, chart } = useMemo(
    () =>
      kingdomComparison(screen, (messageKey) =>
        readMessage(messageKey, language),
      ),
    [screen, language],
  )

  return (
    <>
      <Box className="guild-radar-controls">
        <KingdomField
          label={translate('thievesGuild.inspect')}
          kingdoms={choices}
          color={screen.color}
          onChoose={actions.inspect}
        />
        <KingdomField
          label={translate('thievesGuild.compare')}
          kingdoms={choices}
          color={screen.comparison}
          emptyChoice={translate('thievesGuild.noComparison')}
          onChoose={actions.compare}
        />
      </Box>
      <Typography
        component="p"
        variant="body2"
        className="guild-radar-explanation"
      >
        {translate('thievesGuild.radarHelp')}
      </Typography>
      <Typography
        component="p"
        variant="body2"
        className="guild-radar-status"
        role="status"
      >
        {status}
      </Typography>
      <Typography component="p" variant="body2" className="guild-radar-legend">
        {kingdoms.map(({ color, name }, index) => (
          <Fragment key={color}>
            {index > 0 && SEPARATOR}
            <Box component="span" data-guild-series={index}>
              {name}
            </Box>
          </Fragment>
        ))}
      </Typography>
      {chart && (
        <RankingRadar model={chart} describedBy={SUMMARY_ID} draw={drawRadar} />
      )}
      <Box
        id={SUMMARY_ID}
        className={chart ? SUMMARY_CLASS : `${SUMMARY_CLASS} ${FACTS_CLASS}`}
      >
        <Box component="ul">
          {facts.map((fact) => (
            <Box component="li" key={fact}>
              {fact}
            </Box>
          ))}
        </Box>
      </Box>
    </>
  )
}
