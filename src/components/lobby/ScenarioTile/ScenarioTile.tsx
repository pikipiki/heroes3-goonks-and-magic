import { Box, Button } from '../../../components/material/components.mjs'
import { ScenarioPicture } from '../ScenarioPicture/ScenarioPicture'
import type { ReactNode } from 'react'
import type { ScenarioTileProps } from './ScenarioTile.types'

export function ScenarioTile({
  scenario,
  preview,
  description,
  onChoose,
}: ScenarioTileProps): ReactNode {
  const { index, title, details } = scenario

  return (
    <Button
      type="button"
      className="ui-choice-tile"
      data-choice-value={index}
      onClick={() => onChoose(scenario)}
    >
      <ScenarioPicture preview={preview} description={description} />
      <Box
        component="span"
        className="lobby-choice-copy"
        data-preview-error={
          preview?.status === 'missing' ? description : undefined
        }
      >
        <Box component="span" className="lobby-choice-name" translate="no">
          {title}
        </Box>
        {details && (
          <Box component="small" className="lobby-map-meta">
            {details}
          </Box>
        )}
      </Box>
    </Button>
  )
}
