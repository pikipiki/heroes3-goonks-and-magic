import type { Vector } from '../contracts/relief.types.mjs'

export function addVector(
  [across, upward, away]: Vector,
  [moreAcross, moreUpward, moreAway]: Vector,
  share = 1,
): Vector {
  const sumAcross = across + moreAcross * share
  const sumUpward = upward + moreUpward * share
  const sumAway = away + moreAway * share

  return [sumAcross, sumUpward, sumAway]
}

export function crossVector(
  [across, upward, away]: Vector,
  [otherAcross, otherUpward, otherAway]: Vector,
): Vector {
  const crossAcross = upward * otherAway - away * otherUpward
  const crossUpward = away * otherAcross - across * otherAway
  const crossAway = across * otherUpward - upward * otherAcross

  return [crossAcross, crossUpward, crossAway]
}

export function dotVector(
  [across, upward, away]: Vector,
  [otherAcross, otherUpward, otherAway]: Vector,
): number {
  return across * otherAcross + upward * otherUpward + away * otherAway
}

export function unitVector(vector: Vector): Vector {
  const length = Math.hypot(...vector) || 1
  const [across, upward, away] = vector

  return [across / length, upward / length, away / length]
}

export function directionOf(turn: number, rise = 0): Vector {
  const level = Math.cos(rise)
  const across = Math.cos(turn) * level
  const upward = Math.sin(rise)
  const away = Math.sin(turn) * level

  return [across, upward, away]
}

export function scaled(
  shares: readonly number[],
  size: number,
): readonly number[] {
  return shares.map((share) => share * size)
}
