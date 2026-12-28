import { useId } from 'react'
import { CreaturePortrait } from '../../creature/CreaturePortrait/CreaturePortrait'
import { Box, Button } from '../../../components/material/components.mjs'
import type { ReactElement } from 'react'
import type {
  FilledHeroArmySlotProps,
  HeroArmySlotProps,
  HeroArmySlotStatsProps,
} from './HeroArmySlot.types'

const EMPTY_MARK = '＋'
const SHOOTER_MARK = '🏹'

function SlotStats({ stats, statsId }: HeroArmySlotStatsProps): ReactElement {
  return (
    <Box
      component="dl"
      id={statsId}
      className="creature-stats"
      data-ui-creature-stats
      data-compact="true"
    >
      {stats.map((statistic) => (
        <Box key={statistic.key}>
          <Box component="dt">
            {statistic.abbreviation === null ? (
              statistic.label
            ) : (
              <>
                <Box component="span" className="ui-stat-full">
                  {statistic.label}
                </Box>
                <Box
                  component="abbr"
                  className="ui-stat-short"
                  title={statistic.label}
                >
                  {statistic.abbreviation}
                </Box>
              </>
            )}
          </Box>
          <Box component="dd">{statistic.value}</Box>
        </Box>
      ))}
    </Box>
  )
}

function FilledSlot({
  unit,
  paintCanvas,
  statsId,
  accessibleLabel,
}: FilledHeroArmySlotProps): ReactElement {
  const { portrait } = unit

  return (
    <Box
      className="hero-army-slot-content"
      role="group"
      aria-label={accessibleLabel}
    >
      <Box className="hero-army-slot-art">
        <CreaturePortrait portrait={portrait} paintCanvas={paintCanvas} />
        <Box component="strong" className="hero-army-slot-count">
          {unit.countLabel}
        </Box>
      </Box>
      <Box className="hero-army-slot-info">
        <Box className="hero-army-slot-title">
          <Box component="span" className="hero-army-slot-name">
            {unit.name}
          </Box>
          {unit.shooterLabel !== undefined && (
            <Box
              component="span"
              className="hero-army-shooter-badge"
              title={unit.shooterLabel}
            >
              {SHOOTER_MARK}
            </Box>
          )}
        </Box>
        <SlotStats stats={unit.stats} statsId={statsId} />
      </Box>
    </Box>
  )
}

export function HeroArmySlot({
  slot,
  slotLabel,
  accessibleLabel,
  emptyLabel,
  selected,
  target,
  unit,
  paintCanvas,
}: HeroArmySlotProps): ReactElement {
  const descriptionId = useId()
  const classes = ['hero-army-slot', 'ui-choice-tile']
  if (unit === null) {
    classes.push('hero-army-empty')
  }

  if (selected) {
    classes.push('selected')
  }

  if (target) {
    classes.push('can-target')
  }

  return (
    <Button
      type="button"
      variant="outlined"
      className={classes.join(' ')}
      data-mui-component="Button"
      data-army-slot={slot}
      aria-describedby={unit === null ? undefined : descriptionId}
      aria-pressed={selected}
    >
      <Box component="span" className="hero-army-slot-num" aria-hidden="true">
        {slotLabel}
      </Box>
      {unit === null ? (
        <Box
          className="hero-army-empty-content"
          role="group"
          aria-label={accessibleLabel}
        >
          <Box component="span" className="hero-empty" aria-hidden="true">
            {EMPTY_MARK}
          </Box>
          <Box component="span" className="hero-army-empty-label">
            {emptyLabel}
          </Box>
        </Box>
      ) : (
        <FilledSlot
          unit={unit}
          paintCanvas={paintCanvas}
          statsId={descriptionId}
          accessibleLabel={accessibleLabel}
        />
      )}
    </Button>
  )
}
