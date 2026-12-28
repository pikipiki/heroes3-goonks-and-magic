import React from 'react'
import { Box } from '../../../components/material/components.mjs'
import { Typography } from '../../../components/material/components.mjs'
import { Dialog } from '../../../components/material/components.mjs'
import { DialogTitle } from '../../../components/material/components.mjs'
import { DialogContent } from '../../../components/material/components.mjs'
import { DialogActions } from '../../../components/material/components.mjs'
import { Table } from '../../../components/material/components.mjs'
import { TableHead } from '../../../components/material/components.mjs'
import { TableBody } from '../../../components/material/components.mjs'
import { TableRow } from '../../../components/material/components.mjs'
import { TableCell } from '../../../components/material/components.mjs'
import { Accordion } from '../../../components/material/components.mjs'
import { AccordionSummary } from '../../../components/material/components.mjs'
import { AccordionDetails } from '../../../components/material/components.mjs'
import { HeroesButton } from './controls.js'

import type { ReactElement } from 'react'
import type { ReactNode } from 'react'
import type {
  ConfirmDialogProps,
  HeroesDataTableProps,
  HeroesAccordionProps,
} from './heroes-kit.types'

function rowIdentity(value: ReactNode): string | undefined {
  return value === undefined ? undefined : String(value)
}

export function ConfirmDialog({
  open,
  title,
  children,
  onClose,
  onConfirm,
  cancelLabel = 'Retour',
  confirmLabel = 'Confirmer',
}: ConfirmDialogProps): ReactElement {
  return (
    <Dialog open={open} onClose={onClose} fullWidth={true} maxWidth={'xs'}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>{children}</DialogContent>
      <DialogActions>
        <HeroesButton onClick={onClose}>{cancelLabel}</HeroesButton>
        <HeroesButton tone={'primary'} onClick={onConfirm}>
          {confirmLabel}
        </HeroesButton>
      </DialogActions>
    </Dialog>
  )
}

export function HeroesDataTable({
  label,
  columns,
  rows,
  rowKey = 'id',
}: HeroesDataTableProps): ReactElement {
  return (
    <Box
      component={'div'}
      className={'hk-table-scroll'}
      tabIndex={0}
      role={'region'}
      aria-label={label}
    >
      <Table aria-label={label}>
        <TableHead>
          <TableRow>
            {columns.map((column) => (
              <TableCell key={column.key} scope={'col'}>
                {column.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((quoteRow) => (
            <TableRow key={rowIdentity(quoteRow[rowKey])}>
              {columns.map((column, index) => (
                <TableCell
                  key={column.key}
                  component={index === 0 ? 'th' : 'td'}
                  scope={index === 0 ? 'row' : void 0}
                >
                  {quoteRow[column.key]}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  )
}

export function HeroesAccordion({
  title,
  icon,
  children,
  ...props
}: HeroesAccordionProps): ReactElement {
  const accordionId = React.useId()

  return (
    <Accordion {...props}>
      <AccordionSummary
        id={accordionId + '-summary'}
        aria-controls={accordionId + '-content'}
        expandIcon={
          <Box component={'span'} aria-hidden={true} className={'hk-chevron'}>
            {'\u2304'}
          </Box>
        }
      >
        {icon}
        <Typography component={'span'} variant={'h3'}>
          {title}
        </Typography>
      </AccordionSummary>
      <AccordionDetails>{children}</AccordionDetails>
    </Accordion>
  )
}
