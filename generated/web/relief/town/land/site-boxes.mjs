import { alongAt } from './land-place.mjs'
const USUAL_AREA = { w: 130, h: 120 }
const FAMILIES = new Map([
  ['citadel', 'fort'],
  ['castle', 'fort'],
  ['townHall', 'villageHall'],
  ['cityHall', 'villageHall'],
  ['capitol', 'villageHall'],
])
export function siteOfPicture(name) {
  const dwelling = name.replace(/Up2?(Lvl\d)B?$/, '$1')
  const building = dwelling.replace(/^mageGuild\d$/, 'mageGuild1')
  return FAMILIES.get(building) ?? building
}
function boxOf(
  { middle, foot, distanceFoot = foot, scale },
  { w: width, h: height },
) {
  const along = alongAt(distanceFoot)
  const rise = distanceFoot - foot
  const half = (width * scale) / 2
  const shownHeight = height * scale
  return { across: middle, along, rise, foot, half, height: shownHeight }
}
export function siteBoxes({ sites }, areas) {
  const boxes = new Map()
  for (const [name, site] of Object.entries(sites)) {
    if (site.kind === 'gate') {
      continue
    }
    const pictures = Object.entries(areas).filter(([picture]) => {
      return siteOfPicture(picture) === name
    })
    const known = pictures.map(([, area]) => area)
    const shown = known.length > 0 ? known : [USUAL_AREA]
    const widest = Math.max(...shown.map((area) => area.w))
    const highest = Math.max(...shown.map((area) => area.h))
    boxes.set(name, boxOf(site, { w: widest, h: highest }))
  }
  return boxes
}
