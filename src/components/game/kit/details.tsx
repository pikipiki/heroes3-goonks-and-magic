import React from 'react'
import { Box } from '../../../ui/components.mjs'
import { Typography } from '../../../ui/components.mjs'
import { Dialog } from '../../../ui/components.mjs'
import { DialogTitle } from '../../../ui/components.mjs'
import { DialogContent } from '../../../ui/components.mjs'
import { DialogActions } from '../../../ui/components.mjs'
import { Table } from '../../../ui/components.mjs'
import { TableHead } from '../../../ui/components.mjs'
import { TableBody } from '../../../ui/components.mjs'
import { TableRow } from '../../../ui/components.mjs'
import { TableCell } from '../../../ui/components.mjs'
import { Accordion } from '../../../ui/components.mjs'
import { AccordionSummary } from '../../../ui/components.mjs'
import { AccordionDetails } from '../../../ui/components.mjs'
import type { ReactElement } from 'react'
import type { ReactNode } from 'react'
import { HeroesButton } from './controls.js'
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
          {rows.map((row) => (
            <TableRow key={rowIdentity(row[rowKey])}>
              {columns.map((column, index) => (
                <TableCell
                  key={column.key}
                  component={index === 0 ? 'th' : 'td'}
                  scope={index === 0 ? 'row' : void 0}
                >
                  {row[column.key]}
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
