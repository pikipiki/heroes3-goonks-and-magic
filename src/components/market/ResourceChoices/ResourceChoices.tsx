import {
  Box,
  Button,
  Typography,
} from '../../../components/material/components.mjs'
import { GamePicture } from '../../media/GamePicture/GamePicture'
import type { ReactNode } from 'react'
import type { ResourceChoicesProps } from './ResourceChoices.types'

export function ResourceChoices({
  side,
  title,
  tiles,
  attach,
  onChoose,
}: ResourceChoicesProps): ReactNode {
  const titleId = `market-${side}`

  return (
    <Box component="section" aria-labelledby={titleId} ref={attach}>
      <Typography component="h3" variant="h3" id={titleId}>
        {title}
      </Typography>
      <Box className="market-grid" data-side={side}>
        {tiles.map((tile) => (
          <Button
            key={tile.id}
            type="button"
            className="ui-choice-tile"
            data-resource-id={tile.id}
            aria-pressed={tile.chosen}
            aria-label={tile.label}
            title={tile.exactLabel}
            disabled={tile.blocked}
            onClick={() => onChoose(tile.id)}
          >
            <GamePicture source={tile.picture} />
            <Box component="span" className="market-resource-name">
              {tile.name}
            </Box>
            {tile.stock && (
              <>
                {' '}
                <Box component="small" className="market-resource-amount">
                  {tile.stock}
                </Box>
              </>
            )}
          </Button>
        ))}
      </Box>
    </Box>
  )
}
