import {
  Box,
  MenuItem,
  Select,
} from '../../../components/material/components.mjs'

import type { SelectChangeEvent } from '@mui/material/Select'
import type { ReactNode } from 'react'
import type { CommanderTreeToolbarView } from './CommanderTreeView.types'

const ICON_SIZE = 20
const ALL_SKILLS = 'all'

export function CommanderTreeToolbar({
  title,
  filterLabel,
  selected,
  summary,
  options,
  onFilter,
}: CommanderTreeToolbarView): ReactNode {
  function changeFilter(event: SelectChangeEvent<string>): void {
    const { value } = event.target
    const skillId = value === ALL_SKILLS ? null : Number(value)
    onFilter(skillId)
  }

  return (
    <>
      <Box component="label" className="tree-filter">
        <span>{title}</span>
        <Box component="span" className="material-select-host">
          <Select
            value={selected}
            displayEmpty
            fullWidth
            className="material-select-trigger"
            inputProps={{ 'aria-label': filterLabel }}
            onChange={changeFilter}
          >
            {options.map(({ value, label, artworkUrl }) => (
              <MenuItem key={value} value={value}>
                {artworkUrl ? (
                  <Box
                    component="span"
                    className="ui-select-option"
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      minWidth: 0,
                    }}
                  >
                    <Box
                      component="img"
                      src={artworkUrl}
                      alt=""
                      width={ICON_SIZE}
                      height={ICON_SIZE}
                      sx={{ objectFit: 'contain', flexShrink: 0 }}
                    />
                    <span>{label}</span>
                  </Box>
                ) : (
                  label
                )}
              </MenuItem>
            ))}
          </Select>
        </Box>
      </Box>
      <small className="tree-summary">{summary}</small>
    </>
  )
}
