import { distanceAt, EYE_HEIGHT, HORIZON } from '../town-space.mjs'
export const MIDDLE = 512
const NEAREST_DISTANCE = 1300
export function alongAt(foot) {
  return EYE_HEIGHT * Math.log(distanceAt(foot) / NEAREST_DISTANCE)
}
export function awayAt(along) {
  return NEAREST_DISTANCE * Math.exp(along / EYE_HEIGHT)
}
export function footAt(along) {
  return HORIZON + (EYE_HEIGHT * EYE_HEIGHT) / awayAt(along)
}
export function placeOnLand({ across, along }, rise) {
  const distance = awayAt(along)
  const enlargement = distance / EYE_HEIGHT
  return [(across - MIDDLE) * enlargement, rise * enlargement, distance]
}
