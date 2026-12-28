import {
  Box,
  TableCell,
  TableRow,
} from '../../../components/material/components.mjs'
import { CreaturePortrait } from '../../media/CreaturePortrait/CreaturePortrait'
import type { ReactNode } from 'react'
import type { RecruitLineProps } from './RecruitLine.types'

const LOCK = '🔒'

export function RecruitLine({
  line: { portrait, forms, summoned, stock, nextWeek },
  lockedLabel,
  portalLabel,
}: RecruitLineProps): ReactNode {
  return (
    <TableRow>
      <TableCell component="th" scope="row">
        <Box className="weekly-creatures">
          <CreaturePortrait
            creatureId={portrait.id}
            creatureKey={portrait.key}
            label={portrait.name}
          />
          <Box component="ul">
            {forms.map(({ id: creatureId, name, built }) => (
              <Box
                component="li"
                key={creatureId}
                className={built ? undefined : 'weekly-locked'}
              >
                <Box component="span">{name}</Box>
                {!built && (
                  <>
                    {' '}
                    <Box component="span" role="img" aria-label={lockedLabel}>
                      {LOCK}
                    </Box>
                  </>
                )}
              </Box>
            ))}
            {summoned && (
              <Box component="li" className="weekly-locked">
                {portalLabel}
              </Box>
            )}
          </Box>
        </Box>
      </TableCell>
      <TableCell>{stock}</TableCell>
      <TableCell className="weekly-incoming">{nextWeek}</TableCell>
    </TableRow>
  )
}
