import { ArmyGrid } from '../ArmyGrid/ArmyGrid.js'
import { InventoryGrid } from '../InventoryGrid/InventoryGrid.js'
import {
  Box,
  Stack,
  Typography,
  FormControlLabel,
  Checkbox,
} from '../../../components/material/components.mjs'
import { QuantityControl } from '../heroes-kit.mts'
import { useGameMessage, Action, Heading } from '../shared.js'
import type { ReactElement } from 'react'
import type { TransferPanelProps } from './TransferPanel.types'
import type { SetupHeroSide, SetupHeroPane } from '../setup-hero.types'

export function TransferPanel({
  left,
  right,
  selected,
  route,
  quantity,
  onQuantity,
  onSelect,
  onTransfer,
  onTransferAll,
  split = false,
  onSplit,
  canTransfer = false,
  reason,
  mode = 'army',
}: TransferPanelProps): ReactElement {
  const translate = useGameMessage()

  function render(side: SetupHeroSide, pane: SetupHeroPane): ReactElement {
    return mode === 'army' ? (
      <ArmyGrid
        title={pane.name}
        slots={pane.slots}
        selected={selected?.side === side ? selected.index : undefined}
        onSelect={onSelect ? (index) => onSelect({ side, index }) : undefined}
      />
    ) : (
      <Stack sx={{ gap: 1 }}>
        <Heading>{pane.name}</Heading>
        <InventoryGrid
          slots={pane.slots}
          selected={selected?.side === side ? selected.index : undefined}
          onSelect={onSelect ? (index) => onSelect({ side, index }) : undefined}
        />
      </Stack>
    )
  }

  const maximum = Math.max(
    1,
    Number(route?.from?.count ?? selected?.count) || 1,
  )

  return (
    <Stack data-game-component="transfer" sx={{ gap: 2 }}>
      <Box className="gx-two-panes">
        {render('left', left)}
        {render('right', right)}
      </Box>
      <FormControlLabel
        control={
          <Checkbox
            checked={split}
            onChange={(event) => onSplit?.(event.target.checked)}
            disabled={!onSplit}
          />
        }
        label={translate('gameComponents.splitTheTroop')}
      />
      <QuantityControl
        value={quantity}
        onChange={onQuantity}
        max={maximum}
        label={translate('gameComponents.transferQuantity')}
      />
      {reason && <Typography variant="body2">{reason}</Typography>}
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
        <Action
          primary
          onClick={() =>
            onTransfer?.({ selection: selected, route, quantity, split })
          }
          disabled={!onTransfer || !canTransfer}
        >
          {translate('gameComponents.transfer')}
        </Action>
        <Action onClick={onTransferAll}>
          {translate('gameComponents.transferAll')}
        </Action>
      </Stack>
    </Stack>
  )
}
