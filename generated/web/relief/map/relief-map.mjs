import { openReliefScreen } from '../graphics/relief-screen.mjs'
import { createMapPainter } from './map-painter.mjs'
import { mapGroundAt, pickMapPlace } from './map-picking.mjs'
function shareOf(point, { width, height }) {
  const across = point.x / width
  const down = point.y / height
  return { x: across, y: down }
}
export function openReliefMap({
  host,
  quality,
  start,
  read,
  onShown,
  onLeave,
}) {
  let picture
  function onPicture(next) {
    picture = next
  }
  function prepare(graphics) {
    const painter = createMapPainter(graphics, { read, onPicture })
    start()
    return Promise.resolve(painter)
  }
  function view() {
    return picture?.view ?? 'loading'
  }
  function centre() {
    return picture?.centre
  }
  function pick(point, size) {
    if (!picture) {
      return undefined
    }
    const { camera, standing, opacities } = picture
    return pickMapPlace(shareOf(point, size), camera, standing, opacities)
  }
  function ground(point, size) {
    return picture && mapGroundAt(shareOf(point, size), picture.camera)
  }
  const session = openReliefScreen({
    host,
    quality,
    onShown,
    onLeave,
    prepare,
  })
  if (!session) {
    return undefined
  }
  const { isReady, wake, rest, close } = session
  return { view, centre, pick, ground, isReady, wake, rest, close }
}
