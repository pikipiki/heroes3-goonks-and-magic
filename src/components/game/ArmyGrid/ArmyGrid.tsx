import { FittedText } from '../FittedText/FittedText.js'
import { useState } from 'react'
import {
  Box,
  Stack,
  Typography,
} from '../../../components/material/components.mjs'
import { HeroesButton, ConfirmDialog } from '../heroes-kit.mts'
import { useGameMessage, Picture, Empty, Action, Heading } from '../shared.js'
import type { ReactElement } from 'react'
import type { ArmyGridProps } from './ArmyGrid.types'

export function ArmyGrid({
  slots,
  title,
  selected,
  onSelect,
  onUpgrade,
  upgradeDisabled = false,
  upgradeReason,
}: ArmyGridProps): ReactElement {
  const translate = useGameMessage(),
    [confirm, setConfirm] = useState(false)

  const upgradeUnavailable =
    !onUpgrade || upgradeDisabled || !slots.some((slot) => slot != null)

  return (
    <Stack data-game-component="army" sx={{ gap: 1 }}>
      {title && <Heading>{title}</Heading>}
      <Box className="gx-army-grid">
        {Array.from({ length: 7 }, (_slot, index) => {
          const slot = slots[index]

          return (
            <Stack key={index} sx={[{ minWidth: 0 }, { gap: 0.5 }]}>
              <HeroesButton
                className="gx-army-cell"
                aria-label={
                  (slot?.name || translate('heroArmy.slot.empty')) +
                  ' \xB7 ' +
                  (index + 1)
                }
                aria-pressed={selected === index}
                disabled={!onSelect || slot?.disabled}
                onClick={() => onSelect?.(index)}
              >
                {slot?.art || <Picture src={slot?.image} alt="" size={48} />}
                <Typography component="span">
                  {slot ? slot.count : '+'}
                </Typography>
              </HeroesButton>
              <FittedText maxFont={12} align="center">
                {slot?.name || translate('heroArmy.slot.empty')}
              </FittedText>
            </Stack>
          )
        })}
        <Stack>
          <Action
            className="gx-army-cell"
            onClick={() => setConfirm(true)}
            disabled={upgradeUnavailable}
          >
            {translate('heroArmy.upgradeAll')}
          </Action>
        </Stack>
      </Box>
      {upgradeReason && (
        <Typography variant="body2" color="text.secondary">
          {upgradeReason}
        </Typography>
      )}
      <ConfirmDialog
        open={confirm}
        title={translate('heroArmy.upgradeAll')}
        onClose={() => setConfirm(false)}
        cancelLabel={translate('exchange.cancelFinish')}
        confirmLabel={translate('hillFort.confirm')}
        onConfirm={() => {
          setConfirm(false)
          onUpgrade?.()
        }}
      >
        <Typography>
          {translate(
            'gameComponents.upgradeCompatibleTroopsToTheirLastAvailableEvolution',
          )}
        </Typography>
      </ConfirmDialog>
    </Stack>
  )
}
