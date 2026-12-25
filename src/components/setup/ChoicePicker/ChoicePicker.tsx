import { useState } from 'react'
import { searchKey } from '../../../browser/search-key.mjs'
import { Box, Button, InputBase, Typography } from '../../../ui/components.mjs'
import { PickerDialog } from '../PickerDialog/PickerDialog'
import type { ReactNode } from 'react'
import type { ChoicePickerProps, ChoiceSearchProps } from './ChoicePicker.types'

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
    <>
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
    </>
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
  return (
    <PickerDialog
      open={open}
      container={container}
      labels={labels}
      onClose={onClose}
      onClosed={onClosed}
    >
      <ChoiceSearch
        labels={labels}
        picture={picture}
        choices={choices}
        onChoose={onChoose}
      />
    </PickerDialog>
  )
}
