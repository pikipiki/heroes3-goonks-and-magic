import { guildRankings, UNKNOWN } from './thievesGuildView'
import type { RadarModel } from '../browser/ui/radar-runtime.mjs'
import type { KingdomComparison } from './kingdomComparison.types'
import type {
  ComparedKingdoms,
  GuildKingdom,
  RankingLine,
  Translate,
} from './thievesGuildView.types'

interface ComparedKingdom extends GuildKingdom {
  readonly place: number
}

interface KnownLine {
  readonly label: string
  readonly ranks: readonly number[]
}

const FEWEST_RANKINGS = 3
const CHART_VALUES = 'data'
const SERIES_COLORS = ['#f8d575', '#82d7ef']

function comparedKingdoms(
  kingdoms: readonly GuildKingdom[],
  { color, comparison }: ComparedKingdoms,
): ComparedKingdom[] {
  const places = kingdoms.map((kingdom, place) => ({ ...kingdom, place }))

  const first = places.filter((kingdom) => kingdom.color === color)
  const second = places.filter((kingdom) => kingdom.color === comparison)

  return [...first, ...second]
}

function comparedLines(
  lines: readonly RankingLine[],
  kingdoms: readonly ComparedKingdom[],
): RankingLine[] {
  return lines.map(({ label, ranks }) => ({
    label,
    ranks: kingdoms.map(({ place }) => ranks[place] ?? null),
  }))
}

function knownLine({ label, ranks }: RankingLine): KnownLine[] {
  const known = ranks.filter((rank) => rank !== null)

  const isComplete = known.length > 0 && known.length === ranks.length

  return isComplete ? [{ label, ranks: known }] : []
}

function radarModel(
  lines: readonly KnownLine[],
  kingdoms: readonly ComparedKingdom[],
  last: number,
  translate: Translate,
): RadarModel {
  function mirrored(rank: number): number {
    return last + 1 - rank
  }

  function valuesOf(index: number): readonly number[] {
    const ranksOfKingdom = lines.flatMap(({ ranks }) =>
      ranks.slice(index, index + 1),
    )

    return ranksOfKingdom.map(mirrored)
  }

  function describeRank(value: number): string {
    return `${translate('thievesGuild.rank')} ${mirrored(value)}`
  }

  const metrics = lines.map(({ label }) => ({ name: label, max: last, min: 0 }))
  const series = kingdoms.map(({ color, name }, index) => ({
    id: `kingdom-${color}`,
    label: name,
    color: SERIES_COLORS[index],
    [CHART_VALUES]: valuesOf(index),
    fillArea: index === 0,
    hideMark: false,
    valueFormatter: describeRank,
  }))

  const chartLabel = translate('thievesGuild.radarLabel')

  return {
    metrics,
    series,
    label: chartLabel,
  }
}

function describeFact(
  { label, ranks }: RankingLine,
  kingdoms: readonly ComparedKingdom[],
): string {
  const places = kingdoms.map(
    ({ name }, index) => `${name} ${ranks[index] ?? UNKNOWN}`,
  )

  return `${label}: ${places.join(' ; ')}`
}

export function kingdomComparison(
  choice: ComparedKingdoms,
  translate: Translate,
): KingdomComparison {
  const rankings = guildRankings(choice.guild, translate)
  const kingdoms = comparedKingdoms(rankings.kingdoms, choice)
  const lines = comparedLines(rankings.lines, kingdoms)
  const known = lines.flatMap(knownLine)
  const last = rankings.kingdoms.length

  if (known.length < FEWEST_RANKINGS) {
    const status = translate('thievesGuild.tooFewRankings')
    const facts = lines.map((line) => describeFact(line, kingdoms))

    return {
      kingdoms,
      status,
      facts,
      chart: null,
    }
  }

  const status = `${known.length} ${translate('thievesGuild.knownRankings')}`
  const facts = known.map((line) => describeFact(line, kingdoms))
  const chart = radarModel(known, kingdoms, last, translate)

  return {
    kingdoms,
    status,
    facts,
    chart,
  }
}
