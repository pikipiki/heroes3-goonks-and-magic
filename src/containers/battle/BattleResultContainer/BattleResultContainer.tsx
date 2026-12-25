import { plainGameText } from '../../../browser/game-text.mjs'
import { ResultSide } from '../../../components/battle/ResultSide/ResultSide'
import { TitleHeader } from '../../../components/layout/TitleHeader/TitleHeader'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box, Button, Stack, Typography } from '../../../ui/components.mjs'
import type { ReactNode } from 'react'
import type { MessageKey } from '../../../i18n/messages'
import type { BattleResultContainerProps } from './BattleResultContainer.types'

const LOSSES: readonly MessageKey[] = [
  'battleResult.attackerLosses',
  'battleResult.defenderLosses',
]

export function BattleResultContainer({
  state,
  titleId,
  confirm,
}: BattleResultContainerProps): ReactNode {
  const translate = useTranslation()
  const { report, confirming } = useSource(state)
  const { won: isVictory, description, sides } = report

  return (
    <>
      <TitleHeader
        title={translate(
          isVictory ? 'battleResult.victory' : 'battleResult.defeat',
        )}
        titleId={titleId}
      />
      <Box className="result-content ui-screen-content">
        <Typography
          component="p"
          variant="body2"
          className="result-description"
        >
          {plainGameText(description)}
        </Typography>
        <Box className="result-sides">
          {sides.map((side, place) => (
            <ResultSide
              key={LOSSES[place]}
              place={place}
              side={side}
              labels={{
                outcome: translate(
                  side.winner ? 'battleResult.winner' : 'battleResult.loser',
                ),
                losses: translate(LOSSES[place] ?? 'battleResult.noLosses'),
                noLosses: translate('battleResult.noLosses'),
              }}
            />
          ))}
        </Box>
      </Box>
      <Stack
        component="footer"
        className="ui-action-dock"
        direction="row"
        spacing={1}
        useFlexGap
      >
        <Button
          type="button"
          variant="contained"
          className="primary ui-button"
          data-ui-variant="filled"
          data-result-confirm=""
          aria-busy={confirming || undefined}
          disabled={confirming}
          onClick={confirm}
        >
          {translate('battleResult.confirm')}
        </Button>
      </Stack>
    </>
  )
}
