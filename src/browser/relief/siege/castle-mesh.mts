import { createLandPen } from '../nature/land-pen.mjs'
import { packLand } from '../nature/land-pack.mjs'
import { drawCurtain, drawGate, drawMoat, drawTurrets } from './castle-gate.mjs'
import { drawTower } from './castle-towers.mjs'
import { drawBackWall } from './castle-back-wall.mjs'
import { drawHouses } from './castle-houses.mjs'
import { drawKeep, drawStreet } from './castle-keep.mjs'
import { drawWall } from './castle-walls.mjs'
import type { LandMesh, LandPen } from '../nature/nature.types.mjs'
import type {
  CastlePart,
  CastlePlan,
  CastleTower,
  TowerPart,
  WallPart,
  WallSpan,
} from './castle.types.mjs'

export const CASTLE_PARTS: readonly CastlePart[] = [
  'grounds',
  'upperWall',
  'aboveGate',
  'belowGate',
  'lowerWall',
  'gate',
  'upperTower',
  'lowerTower',
  'keep',
]

const FIRST_SEED = 3
const SEED_STEP = 977
const TOWARDS_FIELD = Math.PI
const RUINED_KEEP_HEIGHT = 200
const CURTAIN: readonly (readonly [number, number])[] = [
  [-64, 16],
  [16, 104],
  [452, 490],
  [574, 631],
  [631, 711],
]
const WALLS: Readonly<Record<WallPart, Omit<WallSpan, 'strength'>>> = {
  upperWall: { start: 104, finish: 190 },
  aboveGate: { start: 190, finish: 280 },
  belowGate: { start: 364, finish: 452 },
  lowerWall: { start: 490, finish: 574 },
}
const TOWERS: Readonly<Record<TowerPart, CastleTower>> = {
  upperTower: {
    across: 612,
    away: 72,
    radius: 33,
    height: 158,
    windows: [
      { turn: TOWARDS_FIELD, height: 86, halfWidth: 4, rise: 19 },
      { turn: TOWARDS_FIELD * 0.8, height: 50, halfWidth: 3.4, rise: 15 },
    ],
  },
  lowerTower: {
    across: 618,
    away: 574,
    radius: 33,
    height: 152,
    windows: [
      { turn: TOWARDS_FIELD, height: 80, halfWidth: 4, rise: 19 },
      { turn: TOWARDS_FIELD * 1.2, height: 46, halfWidth: 3.4, rise: 15 },
    ],
  },
  keep: {
    across: 846,
    away: 336,
    radius: 30,
    height: 262,
    windows: [
      { turn: TOWARDS_FIELD, height: 206, halfWidth: 4, rise: 20 },
      { turn: TOWARDS_FIELD, height: 150, halfWidth: 4, rise: 20 },
      { turn: TOWARDS_FIELD * 0.75, height: 176, halfWidth: 4, rise: 20 },
    ],
  },
}

function drawGrounds(brush: LandPen, { style, hasMoat }: CastlePlan): void {
  drawCurtain(brush, CURTAIN, style)
  drawTurrets(brush, style)

  if (hasMoat) {
    drawMoat(brush, style)
  }

  drawStreet(brush, style)
  drawKeep(brush, style)
  drawHouses(brush, style)
  drawBackWall(brush, style)
}

function drawCornerTower(
  brush: LandPen,
  part: TowerPart,
  { strengths, style }: CastlePlan,
): void {
  const tower = TOWERS[part]
  const isBroken = strengths[part] === 0
  const isRuinedKeep = isBroken && part === 'keep'
  const height = isRuinedKeep ? RUINED_KEEP_HEIGHT : tower.height

  drawTower(brush, { ...tower, height, isBroken, hasFlag: true }, style)
}

export function createCastlePart(part: CastlePart, plan: CastlePlan): LandMesh {
  const seed = FIRST_SEED + CASTLE_PARTS.indexOf(part) * SEED_STEP
  const brush = createLandPen(seed)

  switch (part) {
    case 'grounds':
      drawGrounds(brush, plan)
      break
    case 'gate':
      drawGate(brush, plan)
      break
    case 'upperTower':
    case 'lowerTower':
    case 'keep':
      drawCornerTower(brush, part, plan)
      break
    case 'upperWall':
    case 'aboveGate':
    case 'belowGate':
    case 'lowerWall': {
      const strength = plan.strengths[part]

      drawWall(brush, { ...WALLS[part], strength }, plan.style)
    }
  }

  return packLand(brush)
}
