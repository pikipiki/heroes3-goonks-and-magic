import type { RecruitmentHallState } from '../../src/browser/engine/recruitment-hall-schema.mts'

export interface HallFrame extends RecruitmentHallState {
  readonly mode: string
}

type HallFamily = NonNullable<RecruitmentHallState['fortFamilies']>[number]
type HallCreature = HallFamily['variants'][number]

export const PIKEMAN_ID = 1
export const HALBERDIER_ID = 2
export const PALADIN_ID = 3
export const ARCHER_ID = 4
export const TOWER_ID = 30

export function creature(extra: Partial<HallCreature>): HallCreature {
  return {
    id: PIKEMAN_ID,
    level: 0,
    rank: 0,
    key: 'core:pikeman',
    name: 'Pikeman',
    icon: 'CPRSMALL/1.png',
    attack: 4,
    defense: 5,
    damageMin: 1,
    damageMax: 3,
    health: 10,
    speed: 4,
    built: true,
    count: 5,
    cost: [0, 0, 0, 0, 0, 0, 100],
    ...extra,
  }
}

const HALBERDIER = creature({
  id: HALBERDIER_ID,
  rank: 1,
  key: 'core:halberdier',
  name: 'Halberdier & <Pike>',
  cost: [0, 0, 0, 0, 0, 0, 150],
})
const PALADIN = creature({
  id: PALADIN_ID,
  rank: 2,
  key: 'goonk:paladin',
  name: 'Paladin',
  built: false,
  requiredBuildingId: TOWER_ID,
  cost: [0, 0, 0, 0, 0, 0, 300],
})
const ARCHER = creature({
  id: ARCHER_ID,
  level: 1,
  key: 'core:archer',
  name: 'Archer',
  count: 1,
})

export function hallFrame(extra: Partial<HallFrame> = {}): HallFrame {
  return {
    mode: 'fort',
    turn: true,
    resources: [0, 0, 0, 0, 0, 0, 500],
    armies: [{ slots: [null, { id: PIKEMAN_ID }] }],
    buildings: [{ id: TOWER_ID }],
    fortFamilies: [
      {
        level: 0,
        label: '{Spear} family',
        count: 5,
        variants: [creature({}), HALBERDIER, PALADIN],
      },
      { level: 1, count: 1, variants: [ARCHER] },
    ],
    ...extra,
  }
}

export function stockOf(
  pikemen: number,
  archers: number,
): Pick<HallFrame, 'fortFamilies'> {
  const { fortFamilies = [] } = hallFrame()
  const counts = [pikemen, archers]

  return {
    fortFamilies: fortFamilies.map((family) => {
      const count = counts[family.level] ?? family.count

      return {
        ...family,
        count,
        variants: family.variants.map((unit) => ({ ...unit, count })),
      }
    }),
  }
}
