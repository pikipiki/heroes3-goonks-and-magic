import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '../../../components/material/components.mjs'
import { RecruitLine } from '../RecruitLine/RecruitLine'
import type { ReactNode } from 'react'
import type { RecruitTableProps } from './RecruitTable.types'

export function RecruitTable({ lines, labels }: RecruitTableProps): ReactNode {
  return (
    <Table size="small" aria-label={labels.table}>
      <TableHead>
        <TableRow>
          {[labels.creatures, labels.stock, labels.nextWeek].map((heading) => (
            <TableCell key={heading} component="th" scope="col">
              {heading}
            </TableCell>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {lines.map((line) => (
          <RecruitLine
            key={line.level}
            line={line}
            lockedLabel={labels.locked}
            portalLabel={labels.portal}
          />
        ))}
      </TableBody>
    </Table>
  )
}
