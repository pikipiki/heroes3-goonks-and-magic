import { battleResultHasScore } from '../../../browser/battle-result-stats-label.mts'
import {
  Box,
  Stack,
  Typography,
  List,
  ListItem,
  ListItemText,
} from '../../../components/material/components.mjs'
import { HeroesPanel } from '../heroes-kit.mts'
import { useGameMessage, Picture, Action, Heading } from '../shared.js'
import type { ReactElement } from 'react'
import type { BattleResultProps } from './BattleResult.types'

export function BattleResult({
  won: victory,
  description,
  experience,
  sides,
  score,
  onConfirm,
}: BattleResultProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Stack data-game-component="result" sx={{ gap: 2 }}>
      <Heading>
        {victory
          ? translate('battleResult.victory')
          : translate('battleResult.defeat')}
      </Heading>
      <Typography>{description}</Typography>
      {experience != null && (
        <Typography>
          {experience} {translate('gameComponents.xp')}
        </Typography>
      )}
      {battleResultHasScore(score) && (
        <Typography>
          {translate('gameComponents.score')} : {score}
        </Typography>
      )}
      <Box className="gx-two-panes">
        {sides.map((side) => (
          <HeroesPanel key={side.id}>
            <Stack sx={{ gap: 1 }}>
              <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
                <Picture src={side.portrait} />
                <Heading>{side.name}</Heading>
              </Stack>
              <Typography variant="body2">
                {side.winner
                  ? translate('battleResult.winner')
                  : translate('battleResult.loser')}
              </Typography>
              <Heading>{translate('gameComponents.losses')}</Heading>
              {side.losses.length ? (
                <List disablePadding>
                  {side.losses.map((loss) => (
                    <ListItem key={loss.id} disableGutters sx={{ gap: 1 }}>
                      <Box sx={{ width: 48, height: 48, flexShrink: 0 }}>
                        {loss.art || <Picture src={loss.image} />}
                      </Box>
                      <ListItemText primary={loss.name} />
                      <Typography component="span">−{loss.count}</Typography>
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography>{translate('battleResult.noLosses')}</Typography>
              )}
            </Stack>
          </HeroesPanel>
        ))}
      </Box>
      <Action primary onClick={onConfirm}>
        {translate('hillFort.confirm')}
      </Action>
    </Stack>
  )
}
