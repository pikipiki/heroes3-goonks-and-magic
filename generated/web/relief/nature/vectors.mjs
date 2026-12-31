export function addVector(
  [across, upward, away],
  [moreAcross, moreUpward, moreAway],
  share = 1,
) {
  const sumAcross = across + moreAcross * share
  const sumUpward = upward + moreUpward * share
  const sumAway = away + moreAway * share
  return [sumAcross, sumUpward, sumAway]
}
export function crossVector(
  [across, upward, away],
  [otherAcross, otherUpward, otherAway],
) {
  const crossAcross = upward * otherAway - away * otherUpward
  const crossUpward = away * otherAcross - across * otherAway
  const crossAway = across * otherUpward - upward * otherAcross
  return [crossAcross, crossUpward, crossAway]
}
export function dotVector(
  [across, upward, away],
  [otherAcross, otherUpward, otherAway],
) {
  return across * otherAcross + upward * otherUpward + away * otherAway
}
export function unitVector(vector) {
  const length = Math.hypot(...vector) || 1
  const [across, upward, away] = vector
  return [across / length, upward / length, away / length]
}
export function directionOf(turn, rise = 0) {
  const level = Math.cos(rise)
  const across = Math.cos(turn) * level
  const upward = Math.sin(rise)
  const away = Math.sin(turn) * level
  return [across, upward, away]
}
export function scaled(shares, size) {
  return shares.map((share) => share * size)
}
