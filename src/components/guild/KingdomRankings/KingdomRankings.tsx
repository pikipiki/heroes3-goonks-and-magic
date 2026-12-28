import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '../../../components/material/components.mjs'
import { UNKNOWN } from '../../../utils/thievesGuildView'
import type { ReactNode } from 'react'
import type { GuildKingdom } from '../../../utils/thievesGuildView.types'
import type { KingdomRankingsProps } from './KingdomRankings.types'

function KingdomHeading({ color, name, code }: GuildKingdom): ReactNode {
  return (
    <TableCell component="th" scope="col" aria-label={name}>
      <Box
        component="span"
        className="kingdom-flag"
        data-color={color}
        aria-hidden="true"
      />
      <Box component="abbr" title={name}>
        {code}
      </Box>
    </TableCell>
  )
}

export function KingdomRankings({
  rankings: { kingdoms, lines },
  label,
  heading,
  unknownLabel,
}: KingdomRankingsProps): ReactNode {
  return (
    <Table size="small" aria-label={label}>
      <TableHead>
        <TableRow>
          <TableCell component="th" scope="col">
            {heading}
          </TableCell>
          {kingdoms.map((kingdom) => (
            <KingdomHeading key={kingdom.color} {...kingdom} />
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {lines.map((line) => (
          <TableRow key={line.label}>
            <TableCell component="th" scope="row">
              {line.label}
            </TableCell>
            {kingdoms.map(({ color }, place) => (
              <TableCell key={color}>
                {line.ranks[place] ? (
                  <Box component="span" className="guild-rank">
                    {line.ranks[place]}
                  </Box>
                ) : (
                  <Box component="span" aria-label={unknownLabel}>
                    {UNKNOWN}
                  </Box>
                )}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
