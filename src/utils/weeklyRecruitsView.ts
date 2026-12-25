import type {
  RecruitRow,
  RecruitTown,
} from '../browser/engine/weekly-recruits-schema.mjs'
import type { WeeklyRecruitsScreenState } from '../browser/weekly-recruits.mjs'
import type {
  RecruitLineView,
  WeeklyRecruitsView,
} from './weeklyRecruitsView.types'

const NO_GROWTH = '—'

function linesOf(
  { count, growth, summoned = false, forms = [] }: RecruitRow,
  level: number,
): RecruitLineView[] {
  const [portrait] = forms

  if (!portrait) {
    return []
  }

  return [
    {
      level,
      portrait,
      forms,
      summoned,
      stock: count,
      nextWeek: growth === undefined ? NO_GROWTH : `+${growth}`,
    },
  ]
}

function shownTown(
  towns: readonly RecruitTown[],
  townId: number | undefined,
): RecruitTown | undefined {
  return towns.find((town) => town.id === townId) ?? towns[0]
}

export function weeklyRecruitsView({
  recruits,
  daysLeft,
  townId,
}: WeeklyRecruitsScreenState): WeeklyRecruitsView {
  const { weeklyRecruitsReady, monsterWeekDetails = '', towns = [] } = recruits

  if (!weeklyRecruitsReady) {
    return { kind: 'loading' }
  }

  const town = shownTown(towns, townId)

  if (!town) {
    return { kind: 'empty', week: monsterWeekDetails }
  }

  const lines = (town.weeklyRecruits ?? []).flatMap(linesOf)

  return {
    kind: 'town',
    week: monsterWeekDetails,
    daysLeft,
    town,
    towns,
    lines,
  }
}
