import { required } from './required-value.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type { CreatureRankBonusChange } from '../components/creature/CreatureRankBonuses/CreatureRankBonuses.types.js'
import type {
  CreatureRankDetailsProps,
  CreatureRankStatRow,
} from '../components/creature/CreatureRankDetails/CreatureRankDetails.types.js'
import type { RadarModel, RadarSeries } from './ui/radar-runtime.mjs'

export interface RankStats {
  readonly attack: number
  readonly defense: number
  readonly damageMin: number
  readonly damageMax: number
  readonly health: number
  readonly speed: number
}

export interface RankEntry {
  readonly rank: number
  readonly stats: RankStats
  readonly threshold?: number
  readonly bonuses?: readonly unknown[] | null
}

export interface RankComparison {
  readonly ranks: readonly RankEntry[]
  readonly current: RankEntry
  readonly preview: RankEntry
  readonly isFrench: boolean
  readonly unit: Partial<RankStats> | null | undefined
}

type AttributeName = readonly [name: string, short: string]

interface AttributeDefinition {
  readonly key: string
  readonly en: AttributeName
  readonly fr: AttributeName
  readonly read: (stats: RankStats) => number
  readonly show?: (stats: RankStats) => string
}

interface Scale {
  readonly lowest: number
  readonly highest: number
}

const radarMargin = { top: 24, bottom: 14, left: 36, right: 36 }
const attributeDefinitions: readonly AttributeDefinition[] = [
  {
    key: 'attack',
    en: ['Attack', 'ATK'],
    fr: ['Attaque', 'ATQ'],
    read: (stats) => stats.attack,
  },
  {
    key: 'defense',
    en: ['Defense', 'DEF'],
    fr: ['Défense', 'DÉF'],
    read: (stats) => stats.defense,
  },
  {
    key: 'damage',
    en: ['Damage', 'DMG'],
    fr: ['Dégâts', 'DGT'],
    read: (stats) => (stats.damageMin + stats.damageMax) / 2,
    show: (stats) => `${stats.damageMin}–${stats.damageMax}`,
  },
  {
    key: 'health',
    en: ['Health', 'HP'],
    fr: ['Points de vie', 'PV'],
    read: (stats) => stats.health,
  },
  {
    key: 'speed',
    en: ['Speed', 'SPD'],
    fr: ['Vitesse', 'VIT'],
    read: (stats) => stats.speed,
  },
]

const statNames = [
  'attack',
  'defense',
  'damageMin',
  'damageMax',
  'health',
  'speed',
]

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null

const isRankStats = (stats: unknown): stats is RankStats =>
  isRecord(stats) && statNames.every((name) => Number.isFinite(stats[name]))

export const isRankList = (ranks: unknown): ranks is readonly RankEntry[] =>
  Array.isArray(ranks) &&
  ranks.length > 1 &&
  ranks.every(
    (entry: unknown, index) =>
      isRecord(entry) && entry.rank === index && isRankStats(entry.stats),
  )

function attributeScale(
  definition: AttributeDefinition,
  ranks: readonly RankEntry[],
): Scale {
  const values = ranks.map((entry) => definition.read(entry.stats))
  const lowest = Math.floor(Math.min(...values) * 0.8)
  const highest = Math.max(...values)

  return { lowest, highest: highest > lowest ? highest : lowest + 1 }
}

const scaled = (value: number, scale: Scale) =>
  Math.max(
    0,
    Math.min(
      100,
      ((value - scale.lowest) / (scale.highest - scale.lowest)) * 100,
    ),
  )

function gainChip(
  definition: AttributeDefinition,
  current: RankStats,
  preview: RankStats,
): CreatureRankBonusChange | null {
  if (definition.key === 'damage') {
    const minimum = preview.damageMin - current.damageMin
    const maximum = preview.damageMax - current.damageMax
    if (!minimum && !maximum) return null

    const rising = minimum + maximum > 0

    return {
      label: `${rising ? '▲' : '▼'} ${Math.abs(minimum)}/${Math.abs(maximum)}`,
      tone: rising ? 'success' : 'error',
    }
  }

  const difference = definition.read(preview) - definition.read(current)
  if (!difference) return null

  return {
    label: `${difference > 0 ? '▲' : '▼'} ${Math.abs(difference)}`,
    tone: difference > 0 ? 'success' : 'error',
  }
}

function plainBonus(bonus: unknown): string {
  return String(bonus).replace(/[{}]/g, '')
}

function gainedBonus(bonus: unknown): CreatureRankBonusChange {
  const label = `▲ ${plainBonus(bonus)}`

  return { label, tone: 'success' }
}

function lostBonus(bonus: unknown): CreatureRankBonusChange {
  const label = `▼ ${plainBonus(bonus)}`

  return { label, tone: 'error' }
}

function bonusChanges({
  current,
  preview,
}: RankComparison): CreatureRankBonusChange[] {
  const before = current.bonuses || []
  const after = preview.bonuses || []
  const gained = after.filter((bonus) => !before.includes(bonus))
  const lost = before.filter((bonus) => !after.includes(bonus))
  const increases = gained.map(gainedBonus)
  const decreases = lost.map(lostBonus)

  return [...increases, ...decreases]
}

function shownStats(
  unit: RankComparison['unit'],
  current: RankStats,
  preview: RankStats,
): RankStats {
  const shown = (name: keyof RankStats) => {
    const known = unit?.[name]

    return known !== undefined && Number.isFinite(known)
      ? known + preview[name] - current[name]
      : preview[name]
  }

  return {
    attack: shown('attack'),
    defense: shown('defense'),
    damageMin: shown('damageMin'),
    damageMax: shown('damageMax'),
    health: shown('health'),
    speed: shown('speed'),
  }
}

export function rankDetails(
  comparison: RankComparison,
): CreatureRankDetailsProps {
  const { ranks, isFrench, unit } = comparison
  const current = comparison.current.stats
  const preview = comparison.preview.stats
  const shownCurrent = shownStats(unit, current, current)
  const shownPreview = shownStats(unit, current, preview)
  const rows = attributeDefinitions.map((definition): CreatureRankStatRow => {
    const [name, short] = isFrench ? definition.fr : definition.en
    const scale = attributeScale(definition, ranks)
    const before = scaled(definition.read(current), scale)
    const after = scaled(definition.read(preview), scale)
    const show = definition.show || definition.read

    return {
      name,
      short,
      value: show(shownPreview),
      gain: gainChip(definition, current, preview),
      progress: {
        value: Math.min(before, after),
        buffer: Math.max(before, after),
        label: `${name} · ${show(shownCurrent)} → ${show(shownPreview)}`,
      },
    }
  })
  const language = isFrench ? 'fr' : 'en'
  const label = readMessage('creatureRank.comparison', language)
  const bonusLabel = readMessage('creatureRank.changedAbilities', language)
  const changes = bonusChanges(comparison)
  const bonuses = { label: bonusLabel, changes }

  return { label, rows, bonuses }
}

function rankSeries(
  { rank, stats }: RankEntry,
  { ranks, isFrench }: RankComparison,
  color: string,
): RadarSeries {
  return {
    id: `rank-${rank}`,
    label: (isFrench ? 'Rang ' : 'Rank ') + rank,
    color,
    data: attributeDefinitions.map((definition) =>
      scaled(definition.read(stats), attributeScale(definition, ranks)),
    ),
    valueFormatter: (_value, { dataIndex }) => {
      const definition = required(
        attributeDefinitions[dataIndex],
        'rank attribute',
      )

      return String((definition.show || definition.read)(stats))
    },
  }
}

export function radarModel(comparison: RankComparison): RadarModel {
  const { current, preview, isFrench } = comparison
  const series: RadarSeries[] = [
    {
      ...rankSeries(current, comparison, '#edca84'),
      fillArea: true,
      hideMark: true,
    },
  ]
  if (preview.rank !== current.rank)
    series.push({
      ...rankSeries(
        preview,
        comparison,
        preview.rank > current.rank ? '#b5f07a' : '#ffb4ab',
      ),
      hideMark: false,
    })

  return {
    metrics: attributeDefinitions.map((definition) => ({
      name: (isFrench ? definition.fr : definition.en)[1],
      min: 0,
      max: 100,
    })),
    series,
    margin: radarMargin,
    label: isFrench
      ? `Radar des 5 forces : rang ${current.rank} comparé au rang ${preview.rank}`
      : `Five attributes radar: rank ${current.rank} compared with rank ${preview.rank}`,
  }
}
