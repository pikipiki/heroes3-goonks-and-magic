import type {
  ExperienceDiagnostic,
  ExperienceRow,
  RankValues,
} from './experience-table.types.mts'

const HEADER_COLUMNS = { Mon: 0, B: 1, Mod: 2 }
const FIRST_VALUE = Object.keys(HEADER_COLUMNS).length
const FIELD_COUNT = 14
const RANKS = FIELD_COUNT - FIRST_VALUE
const FIRST_TIER = -8
const MINIMUM_VALUE = -2147483648
const MAXIMUM_VALUE = 2147483647
const INTEGER = /^-?\d+$/u
const DEFAULT_SOURCE = 'crexpbon.txt'

export class ExperienceCompileError extends Error {
  readonly diagnostics: ExperienceDiagnostic[]

  constructor(diagnostics: ExperienceDiagnostic[]) {
    const messages = diagnostics.map(
      ({ source, line, code }) => `${source}:${line} ${code}`,
    )

    super(messages.join('\n'))
    this.diagnostics = diagnostics
  }
}

function completeRanks(values: number[]): values is RankValues {
  return values.length === RANKS
}

function outsideRange(value: number): boolean {
  const withinRange = value >= MINIMUM_VALUE && value <= MAXIMUM_VALUE

  return !Number.isSafeInteger(value) || !withinRange
}

function readRow(
  text: string,
  source: string,
  line: number,
): ExperienceRow | ExperienceDiagnostic | undefined {
  const fields = text
    .split('\t')
    .map((field, index) => (index < FIELD_COUNT ? field.trim() : field))
  const header = Object.entries(HEADER_COLUMNS).every(
    ([name, index]) => fields[index] === name,
  )

  if (header) {
    return undefined
  }

  const [identity, code, modifier] = fields
  const malformed: ExperienceDiagnostic = {
    source,
    line,
    code: 'malformed-row',
  }
  if (!identity || !INTEGER.test(identity)) {
    return malformed
  }

  if (code?.length !== 1 || !modifier) {
    return malformed
  }

  const columns = fields.slice(FIRST_VALUE, FIELD_COUNT)
  if (!columns.every((field) => INTEGER.test(field))) {
    return malformed
  }

  const creature = Number(identity)
  const values = columns.map(Number)
  if (!completeRanks(values)) {
    return malformed
  }

  const validIdentity = Number.isSafeInteger(creature) && creature >= FIRST_TIER

  if (!validIdentity || values.some(outsideRange)) {
    return { source, line, code: 'integer-range' }
  }

  const comment = fields.slice(FIELD_COUNT).join('\t')

  return { creature, code, modifier, values, comment, source, line }
}

export function parseCreatureExperience(
  text: string,
  { source = DEFAULT_SOURCE }: { readonly source?: string } = {},
): ExperienceRow[] {
  if (typeof text !== 'string') {
    throw new TypeError('Expected CREXPBON text')
  }

  const rows: ExperienceRow[] = []
  const diagnostics: ExperienceDiagnostic[] = []
  const lines = text.replace(/^\uFEFF/u, '').split(/\r?\n/u)

  for (const [index, rawLine] of lines.entries()) {
    if (!rawLine.trim() || /^\s*(;|#|\/\/)/u.test(rawLine)) {
      continue
    }

    const record = readRow(rawLine, source, index + 1)

    if (!record) {
      continue
    }

    if ('creature' in record) {
      rows.push(record)
    } else {
      diagnostics.push(record)
    }
  }

  if (diagnostics.length) {
    throw new ExperienceCompileError(diagnostics)
  }

  return rows
}
