import { kingdomRankingRankLabel } from '../../../browser/kingdom-ranking-rank-label.mts'
import { kingdomRankingPlayerOptions } from '../../../browser/kingdom-ranking-player-options.mts'
import { kingdomRankingPlayer } from '../../../browser/kingdom-ranking-player.mts'
import {
  Box,
  Stack,
  Typography,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  Chip,
} from '../../../components/material/components.mjs'
import { useGameMessage, Picture, Empty, SelectField } from '../shared.js'
import type { ReactElement } from 'react'
import type { ServiceKey } from '../services.types'
import type {
  KingdomRankingProps,
  RankingEntryRowProps,
} from './KingdomRanking.types'

function RankingEntryRow({
  entry,
  players,
}: RankingEntryRowProps): ReactElement {
  const translate = useGameMessage()
  const player = kingdomRankingPlayer(players, entry.playerId)

  return (
    <ListItem disableGutters sx={{ gap: 1, borderBottom: '1px solid #a5884b' }}>
      <Chip
        label={kingdomRankingRankLabel(entry.known, entry.rank, '\u2014')}
      />
      <Picture src={player?.flag} size={24} />
      <ListItemText primary={player?.name} />
      <Typography variant="body2">
        {entry.known === false
          ? translate('thievesGuild.unknown')
          : entry.value}
      </Typography>
    </ListItem>
  )
}

export function KingdomRanking({
  players,
  metrics,
  selectedMetric,
  onMetric,
  selectedPlayer,
  onPlayer,
  details = [],
  height = 360,
}: KingdomRankingProps): ReactElement {
  const translate = useGameMessage(),
    metric = metrics.find((entry) => entry.id === selectedMetric) || metrics[0]

  return (
    <Stack data-game-component="ranking" sx={{ gap: 1.5 }}>
      <Tabs
        value={metric?.id ?? false}
        onChange={(_event, metricId: ServiceKey) => onMetric?.(metricId)}
        variant="scrollable"
        aria-label={translate('gameComponents.rankings')}
      >
        {metrics.map((entry) => (
          <Tab
            key={entry.id}
            label={entry.name}
            value={entry.id}
            disabled={!onMetric}
          />
        ))}
      </Tabs>
      <Box sx={{ maxHeight: height, overflow: 'auto' }}>
        {metric ? (
          <List disablePadding>
            {metric.entries.map((entry) => (
              <RankingEntryRow
                key={entry.playerId}
                entry={entry}
                players={players}
              />
            ))}
          </List>
        ) : (
          <Empty />
        )}
      </Box>
      <SelectField
        label={translate('gameComponents.playerIntelligence')}
        value={selectedPlayer}
        options={kingdomRankingPlayerOptions(players)}
        onChange={onPlayer}
      />
      <List disablePadding>
        {details.map((entry) => (
          <ListItem key={entry.id} disableGutters>
            <ListItemText
              primary={entry.label}
              secondary={
                entry.known === false
                  ? translate('thievesGuild.unknown')
                  : entry.value
              }
            />
          </ListItem>
        ))}
      </List>
    </Stack>
  )
}
