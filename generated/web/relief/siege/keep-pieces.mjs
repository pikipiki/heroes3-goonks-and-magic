export function blockOf(
  [across, away],
  [halfAcross, halfAway],
  [lower, upper],
  look = {},
) {
  return { across, away, halfAcross, halfAway, lower, upper, ...look }
}
export function gableOf([across, away], [halfAcross, halfAway], [lower, rise]) {
  return { across, away, halfAcross, halfAway, lower, rise }
}
export function towerOf(
  role,
  [across, away],
  [radius, height],
  hasFlag = false,
) {
  return { role, across, away, radius, height, hasFlag }
}
