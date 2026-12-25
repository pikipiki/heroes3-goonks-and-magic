import { fail } from './bridge-error.mjs'

export interface CreatureAnimation {
  readonly eraId: number
  readonly graphics: {
    readonly timeBetweenFidgets: number
    readonly animationTime: {
      readonly walk: number
      readonly attack: number
      readonly idle: number
    }
    missile?: {
      offset: {
        readonly upperX: number
        readonly upperY: number
        readonly middleX: number
        readonly middleY: number
        readonly lowerX: number
        readonly lowerY: number
      }
      readonly frameAngles: readonly number[]
      readonly attackClimaxFrame: number
    }
  }
  readonly referenceName: string
  readonly source: string
}

export function readCreatureAnimationTable(
  text: string,
  { source = 'cranim.txt' }: { readonly source?: string } = {},
): CreatureAnimation[] {
  const rows: CreatureAnimation[] = []
  for (const [index, line] of text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .entries()) {
    if (index < 2 || !line.trim()) continue

    const fields = line.split('\t')
    const numbers = fields.slice(0, 24).map(Number)
    if (
      fields.length < 24 ||
      fields.slice(0, 24).some((value) => !value.trim()) ||
      numbers.some((value) => !Number.isFinite(value))
    )
      fail(
        'INVALID_ANIMATION',
        'Expected 24 numeric animation columns',
        source + ':' + (index + 1),
      )

    const column = (position: number) => Number(numbers[position])

    const [timeBetweenFidgets, walk, attack] = [column(0), column(1), column(2)]
    const graphics: CreatureAnimation['graphics'] = {
      timeBetweenFidgets,
      animationTime: { walk, attack, idle: 10 },
    }
    if (timeBetweenFidgets < 0 || walk <= 0 || attack <= 0)
      fail(
        'INVALID_ANIMATION',
        'Invalid animation timing',
        source + ':' + (index + 1),
      )

    if (numbers[10] !== 0 || numbers[23] !== 0)
      graphics.missile = {
        offset: {
          upperX: column(4),
          upperY: column(5),
          middleX: column(6),
          middleY: column(7),
          lowerX: column(8),
          lowerY: column(9),
        },
        frameAngles: numbers.slice(10, 22),
        attackClimaxFrame: column(23),
      }

    rows.push({
      eraId: rows.length,
      graphics,
      referenceName: fields[24] ?? '',
      source: source + ':' + (index + 1),
    })
  }

  if (!rows.length)
    fail('EMPTY_ANIMATION_TABLE', 'No creature animation rows', source)

  return rows
}
