import { useId, useState } from 'react'
import { searchKey } from '../../../browser/search-key.mjs'
import {
  Box,
  Button,
  IconButton,
  InputBase,
  Stack,
  Toolbar,
  Typography,
} from '../../../ui/components.mjs'
import { GameDialog } from '../../layout/GameDialog/GameDialog'
import './ChoicePicker.css'
import type { ReactNode } from 'react'
import type { ChoicePickerProps, ChoiceSearchProps } from './ChoicePicker.types'

const PICKER_ATTRIBUTES = {
  className: 'lobby-picker choice-picker',
  'data-kind': 'map',
  'data-ui-app': 'heroes',
  'data-ui-screen': 'scenario-picker',
}

function ChoiceSearch({
  labels,
  picture,
  choices,
  onChoose,
}: ChoiceSearchProps): ReactNode {
  const [query, setQuery] = useState('')
  const wanted = searchKey(query.trim())
  const matches = choices.filter(({ label }) =>
    searchKey(label).includes(wanted),
  )

  return (
    <Box className="lobby-picker-content">
      <label className="lobby-picker-search">
        {labels.search}
        <InputBase
          type="search"
          className="ui-native-input-root"
          placeholder={labels.searchHint}
          slotProps={{ input: { 'aria-label': labels.searchField } }}
          value={query}
          onChange={({ target }) => setQuery(target.value)}
        />
      </label>
      <Box className="lobby-picker-grid" role="group" aria-label={labels.title}>
        {matches.map((choice) => (
          <Button
            key={choice.id}
            type="button"
            className="ui-choice-tile"
            onClick={() => onChoose(choice)}
          >
            <Box component="img" src={picture} alt="" />
            <Box component="span" className="lobby-choice-copy">
              <Box
                component="span"
                className="lobby-choice-name"
                translate="no"
              >
                {choice.label}
              </Box>
            </Box>
          </Button>
        ))}
      </Box>
      {matches.length === 0 && (
        <Typography
          component="p"
          variant="body2"
          className="lobby-picker-empty"
        >
          {labels.empty}
        </Typography>
      )}
    </Box>
  )
}

export function ChoicePicker({
  open,
  container,
  labels,
  picture,
  choices,
  onChoose,
  onClose,
  onClosed,
}: ChoicePickerProps): ReactNode {
  const titleId = useId()

  return (
    <GameDialog
      open={open}
      container={container}
      labelledBy={titleId}
      surface={PICKER_ATTRIBUTES}
      onClose={onClose}
      onClosed={onClosed}
    >
      <Toolbar
        component="header"
        variant="dense"
        disableGutters
        className="ui-screen-header"
      >
        <Typography component="h2" variant="h2" id={titleId}>
          {labels.title}
        </Typography>
        <IconButton
          type="button"
          className="ui-header-close-control ui-icon-button"
          aria-label={labels.close}
          onClick={onClose}
        >
          ✕
        </IconButton>
      </Toolbar>
      <ChoiceSearch
        labels={labels}
        picture={picture}
        choices={choices}
        onChoose={onChoose}
      />
      <Stack component="footer" className="ui-action-dock">
        <Button
          type="button"
          className="ui-button back-button"
          data-ui-variant="tonal"
          onClick={onClose}
        >
          {labels.back}
        </Button>
      </Stack>
    </GameDialog>
  )
}
