import { battleActionDisabled } from '../../../browser/battle-action-disabled.mts'
import { battleInitiativeChip } from '../../../browser/battle-initiative-chip.mts'
import { Stack, Chip } from '../../../components/material/components.mjs'
import { StatGrid, ChoiceTile, ActionDock } from '../heroes-kit.mts'
import { useGameMessage, Picture, Action } from '../shared.js'
import type { ReactElement } from 'react'
import type { BattleHUDProps } from './BattleHUD.types'

export function BattleHUD({
  active,
  stats = [],
  effects = [],
  initiative = [],
  actions,
  onAction,
  onInspect,
}: BattleHUDProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Stack data-game-component="battle-hud" sx={{ gap: 1.5 }}>
      <ChoiceTile
        name={active.name}
        subtitle={active.count + ' \xB7 ' + active.health}
        disabled={!onInspect}
        onClick={onInspect}
      >
        <Picture src={active.image} size={48} />
      </ChoiceTile>
      <StatGrid stats={stats} />
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
        {effects.map((effect) => (
          <Chip key={effect.id} label={effect.name} />
        ))}
      </Stack>
      <Stack
        direction="row"
        className="gx-initiative"
        role="group"
        aria-label={translate('gameComponents.creatureOrder')}
        sx={{ gap: 1 }}
      >
        {initiative.map((unit) => (
          <Chip
            key={unit.id}
            label={unit.name}
            variant={battleInitiativeChip(Boolean(unit.active))}
          />
        ))}
      </Stack>
      <ActionDock>
        {actions.map((action) => (
          <Action
            key={action.id}
            onClick={() => onAction?.(action.id)}
            disabled={battleActionDisabled(Boolean(onAction), action.enabled)}
            primary={action.primary}
          >
            {action.label}
          </Action>
        ))}
      </ActionDock>
    </Stack>
  )
}
