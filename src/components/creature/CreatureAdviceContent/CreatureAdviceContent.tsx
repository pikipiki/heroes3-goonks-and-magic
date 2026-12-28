import { readMessage } from '../../../i18n/messages'
import {
  Box,
  Button,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Toolbar,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactElement } from 'react'
import type { AdviceUnit } from '../../../browser/creature-advice-dialog.types.mjs'
import type { TeamNote } from '../../../browser/creature-team-compatibility.mjs'
import type { MessageKey } from '../../../i18n/messages'
import type {
  AdviceNotesProps,
  CreatureAdviceContentProps,
} from './CreatureAdviceContent.types'

const CLOSE_SYMBOL = '✕'
const VERDICT_SYMBOLS = {
  'creatureAdvice.recommended': '✓',
  'creatureAdvice.mixed': '≈',
  'creatureAdvice.notRecommended': CLOSE_SYMBOL,
}
const NOTE_SYMBOLS = {
  good: '✓',
  warning: '⚠',
  neutral: '•',
}

function unitTitle(unit: AdviceUnit): string {
  return `${unit.name ?? ''} × ${String(unit.count)}`
}

function verdictKey(verdict: string): keyof typeof VERDICT_SYMBOLS {
  if (verdict === 'recommended') {
    return 'creatureAdvice.recommended'
  }

  if (verdict === 'neutral') {
    return 'creatureAdvice.mixed'
  }

  return 'creatureAdvice.notRecommended'
}

function targetRoleKey(action: string | undefined): MessageKey {
  if (action === 'merge') {
    return 'creatureAdvice.yourStack'
  }

  if (action === 'add') {
    return 'creatureAdvice.weakest'
  }

  return 'creatureAdvice.replace'
}

function noteSymbol(kind: TeamNote['kind']): string {
  if (kind === 'good') {
    return NOTE_SYMBOLS.good
  }

  if (kind === 'warn') {
    return NOTE_SYMBOLS.warning
  }

  return NOTE_SYMBOLS.neutral
}

function AdviceTable({
  unit,
  advice,
  language,
}: Pick<
  CreatureAdviceContentProps,
  'unit' | 'advice' | 'language'
>): ReactElement {
  const { action, comparison, targetUnit } = advice

  return (
    <Table className="exchange-advice-table" size="small">
      <TableHead>
        <TableRow>
          <TableCell component="th" scope="col">
            {readMessage('creatureAdvice.criteria', language)}
          </TableCell>
          <TableCell
            className="exchange-advice-table__col--candidate"
            component="th"
            scope="col"
          >
            <Box component="small">
              {readMessage('creatureAdvice.incoming', language)}
            </Box>
            <Box component="span">{unitTitle(unit)}</Box>
          </TableCell>
          {targetUnit && (
            <TableCell
              className="exchange-advice-table__col--target"
              component="th"
              scope="col"
            >
              <Box component="small">
                {readMessage(targetRoleKey(action), language)}
              </Box>
              <Box component="span">{unitTitle(targetUnit)}</Box>
            </TableCell>
          )}
        </TableRow>
      </TableHead>
      <TableBody>
        {comparison?.map((rowEntry) => (
          <TableRow
            key={rowEntry.key}
            className={
              rowEntry.highlight
                ? 'exchange-advice-table__row--score'
                : undefined
            }
          >
            <TableCell component="th" scope="row">
              {rowEntry.label}
            </TableCell>
            <TableCell
              component="td"
              className={`exchange-advice-table__val exchange-advice-table__val--${rowEntry.diff}`}
            >
              {rowEntry.candidateDisplay}
            </TableCell>
            {targetUnit && (
              <TableCell
                component="td"
                className="exchange-advice-table__val exchange-advice-table__val--target"
              >
                {rowEntry.targetDisplay}
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function AdviceNotes({ notes, language }: AdviceNotesProps): ReactElement {
  return (
    <Box component="section" className="exchange-advice-notes">
      <Typography
        component="h2"
        variant="h2"
        className="exchange-advice-notes__title"
      >
        {readMessage('creatureAdvice.teamSynergy', language)}
      </Typography>
      <Box component="ul" className="exchange-advice-notes__list">
        {notes.map(({ kind, text }) => (
          <Box
            key={`${kind}:${text}`}
            component="li"
            className={`exchange-advice-notes__item exchange-advice-notes__item--${kind}`}
          >
            <Box component="span" aria-hidden="true">
              {noteSymbol(kind)}
            </Box>
            <Box component="span">{text}</Box>
          </Box>
        ))}
      </Box>
    </Box>
  )
}

function AdviceSummary({
  advice,
  language,
}: Pick<CreatureAdviceContentProps, 'advice' | 'language'>): ReactElement {
  const { verdict, headline, why: rationale } = advice
  const labelKey = verdictKey(verdict)
  const verdictLabel = readMessage(labelKey, language)

  return (
    <Box component="section" className="exchange-advice-dialog__summary">
      <Box
        component="span"
        className={`exchange-advice-dialog__verdict exchange-advice-dialog__verdict--${verdict}`}
      >
        {VERDICT_SYMBOLS[labelKey]} {verdictLabel}
      </Box>
      <Typography
        component="p"
        variant="body2"
        className="exchange-advice-dialog__headline"
      >
        {headline}
      </Typography>
      {rationale && (
        <Typography
          component="p"
          variant="body2"
          className="exchange-advice-dialog__why"
        >
          {rationale}
        </Typography>
      )}
    </Box>
  )
}

export function CreatureAdviceContent({
  unit,
  advice,
  language,
  selectionLabel,
  onClose,
  onSelect,
}: CreatureAdviceContentProps): ReactElement {
  const { teamNotes } = advice
  const hasNotes = teamNotes && teamNotes.length > 0

  return (
    <>
      <Toolbar
        component="header"
        className="exchange-advice-dialog__header"
        disableGutters
        variant="dense"
      >
        <Typography
          component="h1"
          variant="h1"
          id="exchange-advice-title"
          className="exchange-advice-dialog__title"
        >
          {unitTitle(unit)}
        </Typography>
        <IconButton
          className="exchange-advice-dialog__close"
          data-advice-close
          data-mui-component="IconButton"
          type="button"
          aria-label={readMessage('common.close', language)}
          autoFocus
          onClick={onClose}
        >
          {CLOSE_SYMBOL}
        </IconButton>
      </Toolbar>
      <AdviceSummary advice={advice} language={language} />
      <Box className="exchange-advice-dialog__body">
        <Typography component="p" variant="body2">
          {readMessage('creatureAdvice.averageDamage', language)}
        </Typography>
        <AdviceTable unit={unit} advice={advice} language={language} />
        {hasNotes && <AdviceNotes notes={teamNotes} language={language} />}
      </Box>
      {selectionLabel !== undefined && (
        <Stack
          component="footer"
          direction="row"
          spacing={1}
          useFlexGap
          className="exchange-advice-dialog__footer"
        >
          <Button
            type="button"
            variant="contained"
            className="primary"
            data-advice-select
            data-mui-component="Button"
            onClick={onSelect}
          >
            {selectionLabel}
          </Button>
        </Stack>
      )}
    </>
  )
}
