import { filterSpellPickerEntries } from '../../../browser/spell-picker-filter.mts'
import { useState } from 'react'
import {
  Box,
  Stack,
  Typography,
  Chip,
  Tabs,
  Tab,
  TextField,
  Alert,
} from '../../../components/material/components.mjs'
import { HeroesPanel, ChoiceTile } from '../heroes-kit.mts'
import { useGameMessage, Picture, Empty, Action, Heading } from '../shared.js'
import type { ReactElement } from 'react'
import type {
  SpellPickerProps,
  SpellDetailsProps,
  SpellTilesProps,
} from './SpellPicker.types'

function SpellDetails({ chosen }: SpellDetailsProps): ReactElement {
  return (
    <HeroesPanel>
      <Stack sx={{ gap: 1 }}>
        <Heading>{chosen.name}</Heading>
        <Typography>{chosen.description}</Typography>
        <Typography variant="body2">{chosen.targetLabel}</Typography>
        {chosen.reason && <Alert severity="warning">{chosen.reason}</Alert>}
      </Stack>
    </HeroesPanel>
  )
}

function SpellTiles({
  filtered,
  selected,
  onSelect,
  onChoose,
  oneClick,
  readOnly,
}: SpellTilesProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Box className="gx-spell-grid">
      {filtered.length ? (
        filtered.map((spell) => (
          <ChoiceTile
            key={spell.id}
            name={spell.name}
            subtitle={spell.mana + ' ' + translate('heroSheet.manaUnit')}
            selected={spell.id === selected}
            disabled={!onSelect}
            onClick={() => {
              onSelect?.(spell.id)
              const canChooseImmediately =
                !readOnly && oneClick && spell.enabled && onChoose

              if (canChooseImmediately) {
                onChoose(spell)
              }
            }}
          >
            <Picture src={spell.image} />
            {!spell.enabled && (
              <Chip
                size="small"
                label={translate('buildingPrice.unavailable')}
              />
            )}
          </ChoiceTile>
        ))
      ) : (
        <Empty />
      )}
    </Box>
  )
}

export function SpellPicker({
  spells,
  schools,
  school,
  onSchool,
  selected,
  onSelect,
  onChoose,
  oneClick = false,
  readOnly = false,
  lastSpell,
  onReuse,
}: SpellPickerProps): ReactElement {
  const translate = useGameMessage(),
    [query, setQuery] = useState('')
  const filtered = filterSpellPickerEntries(spells, school, query),
    chosen = filtered.find((spell) => spell.id === selected)

  const reuseDisabled = !onReuse || !lastSpell || lastSpell.enabled === false

  return (
    <Stack data-game-component="spells" sx={{ gap: 1.5 }}>
      {!readOnly && (
        <Action onClick={() => onReuse?.(lastSpell)} disabled={reuseDisabled}>
          {translate('spellbook.reuseLast')}
        </Action>
      )}
      <Tabs
        value={school || 'all'}
        onChange={(_event, value: string) => onSchool?.(value)}
        variant="scrollable"
        aria-label={translate('spellbook.school')}
      >
        {schools.map((entry) => (
          <Tab
            key={entry.id}
            value={entry.id}
            label={entry.name}
            disabled={!onSchool}
          />
        ))}
      </Tabs>
      <TextField
        label={translate('gameComponents.searchSpells')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <SpellTiles
        filtered={filtered}
        selected={selected}
        onSelect={onSelect}
        onChoose={onChoose}
        oneClick={oneClick}
        readOnly={readOnly}
      />
      {chosen && <SpellDetails chosen={chosen} />}
      {!readOnly && (
        <Action
          primary
          onClick={() => onChoose?.(chosen)}
          disabled={!onChoose || !chosen?.enabled}
        >
          {translate('gameComponents.chooseTarget')}
          {chosen &&
            ' \xB7 ' + chosen.mana + ' ' + translate('heroSheet.manaUnit')}
        </Action>
      )}
    </Stack>
  )
}
