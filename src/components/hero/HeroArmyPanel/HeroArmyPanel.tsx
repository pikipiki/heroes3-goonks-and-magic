import { useSource } from '../../../hooks/useSource'
import { Box, Button } from '../../../components/material/components.mjs'
import { HeroArmySlot } from '../HeroArmySlot/HeroArmySlot'
import type { ReactElement } from 'react'
import type { HeroArmyPanelProps } from './HeroArmyPanel.types'

const ARMY_UPGRADE_ICON = './web/h3-theme/troops.svg'

export function HeroArmyPanel({
  state,
  onUpgradeAll,
}: HeroArmyPanelProps): ReactElement {
  const { slots, upgradeLabel, upgradeDisabled } = useSource(state)

  return (
    <Box className="hero-army-panel">
      <Box className="hero-army-slots">
        {slots.map((props) => (
          <HeroArmySlot key={props.slot} {...props} />
        ))}
      </Box>
      <Button
        type="button"
        variant="outlined"
        className="army-upgrade-all ui-action-tile ui-choice-tile"
        data-mui-component="Button"
        data-hero-upgrade-all
        disabled={upgradeDisabled}
        onClick={onUpgradeAll}
      >
        <Box
          component="img"
          src={ARMY_UPGRADE_ICON}
          alt=""
          aria-hidden="true"
        />
        <Box component="span">{upgradeLabel}</Box>
      </Button>
    </Box>
  )
}
