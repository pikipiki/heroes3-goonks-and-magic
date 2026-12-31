import type {
  KeepBlock,
  KeepGable,
  KeepTower,
  Pair,
  TowerRole,
} from './castle-shape.types.mjs'

export function blockOf(
  [across, away]: Pair,
  [halfAcross, halfAway]: Pair,
  [lower, upper]: Pair,
  look: Partial<KeepBlock> = {},
): KeepBlock {
  return { across, away, halfAcross, halfAway, lower, upper, ...look }
}

export function gableOf(
  [across, away]: Pair,
  [halfAcross, halfAway]: Pair,
  [lower, rise]: Pair,
): KeepGable {
  return { across, away, halfAcross, halfAway, lower, rise }
}

export function towerOf(
  role: TowerRole,
  [across, away]: Pair,
  [radius, height]: Pair,
  hasFlag = false,
): KeepTower {
  return { role, across, away, radius, height, hasFlag }
}
