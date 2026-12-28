import {
  Box,
  Stack,
  Typography,
  TextField,
} from '../../../components/material/components.mjs'
import { HeroesAccordion } from '../heroes-kit.mts'
import { useGameMessage, Action, SelectField } from '../shared.js'
import type { ReactElement } from 'react'
import type { SearchFilterBarProps } from './SearchFilterBar.types'

export function SearchFilterBar({
  query,
  onQuery,
  filters = [],
  count,
  onReset,
  busy = false,
  children,
}: SearchFilterBarProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Stack data-game-component="search" sx={{ gap: 1.5 }}>
      <TextField
        label={translate('picker.search')}
        value={query}
        onChange={(event) => onQuery?.(event.target.value)}
        disabled={busy || !onQuery}
        fullWidth
      />
      {filters.length > 0 && (
        <HeroesAccordion title={translate('filters.title')}>
          <Box className="gx-form-grid">
            {filters.map((filter) => (
              <SelectField
                key={filter.id}
                {...filter}
                disabled={busy || filter.disabled}
              />
            ))}
          </Box>
          {children}
        </HeroesAccordion>
      )}
      <Stack
        direction="row"
        sx={{ gap: 1, alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Typography role="status" variant="body2">
          {count} {translate('gameComponents.results')}
        </Typography>
        <Action onClick={onReset} disabled={busy}>
          {translate('filters.reset')}
        </Action>
      </Stack>
    </Stack>
  )
}
