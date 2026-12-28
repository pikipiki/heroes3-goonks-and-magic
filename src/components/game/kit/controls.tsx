import React from 'react'
import { Button } from '../../../components/material/components.mjs'
import { IconButton } from '../../../components/material/components.mjs'
import { Box } from '../../../components/material/components.mjs'
import { Typography } from '../../../components/material/components.mjs'
import { TextField } from '../../../components/material/components.mjs'
import { Slider } from '../../../components/material/components.mjs'
import type { ReactElement } from 'react'
import type { ChangeEvent } from 'react'
import type { SyntheticEvent } from 'react'
import type {
  HeroesButtonProps,
  HeroesCloseProps,
  EvolutionCardProps,
  QuantityControlProps,
  ArmySlotProps,
  ChoiceTileProps,
} from './heroes-kit.types'

export function HeroesButton({
  tone = 'secondary',
  children,
  ...props
}: HeroesButtonProps): ReactElement {
  return (
    <Button variant={tone === 'primary' ? 'contained' : 'outlined'} {...props}>
      {children}
    </Button>
  )
}

export function HeroesClose({
  label = 'Fermer',
  ...props
}: HeroesCloseProps): ReactElement {
  return (
    <IconButton aria-label={label} {...props}>
      <Box component={'span'} aria-hidden={true}>
        {'\xD7'}
      </Box>
    </IconButton>
  )
}

export function QuantityControl({
  value,
  onChange,
  max,
  label = 'Quantit\xE9',
  disabled = false,
}: QuantityControlProps): ReactElement {
  const inputId = React.useId(),
    external = label.length > 12
  const normalize = (inputValue: unknown): number =>
    Math.max(1, Math.min(Math.max(1, max), Math.trunc(Number(inputValue) || 1)))
  return (
    <Box className={'hk-quantity'}>
      {external && (
        <Typography
          component={'label'}
          htmlFor={inputId}
          variant={'caption'}
          sx={{
            gridColumn: '1 / -1',
          }}
        >
          {label}
        </Typography>
      )}
      <TextField
        id={inputId}
        type={'number'}
        label={external ? void 0 : label}
        value={value}
        disabled={disabled || !onChange || max < 1}
        onChange={(event) => onChange?.(normalize(event.target.value))}
        slotProps={{
          htmlInput: {
            'aria-label': label,
            min: 1,
            max: Math.max(1, max),
            step: 1,
          },
        }}
      />
      <Slider
        value={value}
        min={1}
        max={Math.max(2, max)}
        disabled={disabled || !onChange || max < 2}
        onChange={(_event: Event, next: number) => onChange?.(next)}
        aria-label={label}
      />
    </Box>
  )
}

export function EvolutionCard({
  name,
  tier,
  selected,
  onClick,
  children,
  ...props
}: EvolutionCardProps): ReactElement {
  return (
    <Button
      className={'hk-evolution'}
      onClick={onClick}
      aria-pressed={selected}
      {...props}
    >
      {children}
      <Box component={'span'} className={'hk-evolution-label'}>
        <Box component={'span'} className={'hk-tier'}>
          {tier}
        </Box>
        {name}
      </Box>
    </Button>
  )
}

export function ArmySlot({
  name,
  count,
  selected,
  onClick,
  children,
  emptyLabel = 'Libre',
}: ArmySlotProps): ReactElement {
  return (
    <Button
      className={'hk-army-slot'}
      aria-pressed={selected}
      onClick={onClick}
    >
      {children || (
        <Box component={'span'} aria-hidden={true}>
          {'+'}
        </Box>
      )}
      <Box component={'span'}>{name || emptyLabel}</Box>
      {count != null && <Box component={'strong'}>{count}</Box>}
    </Button>
  )
}

export function ChoiceTile({
  name,
  subtitle,
  selected,
  onClick,
  children,
  ...props
}: ChoiceTileProps): ReactElement {
  return (
    <Button
      className={'hk-choice-tile'}
      aria-pressed={selected}
      onClick={onClick}
      {...props}
    >
      {children}
      <Box component={'span'}>
        {name}
        {subtitle && <Box component={'small'}>{subtitle}</Box>}
      </Box>
    </Button>
  )
}
