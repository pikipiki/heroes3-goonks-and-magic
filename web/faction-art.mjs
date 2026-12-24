const towns = new Set([
  'castle',
  'rampart',
  'tower',
  'inferno',
  'necropolis',
  'dungeon',
  'stronghold',
  'fortress',
  'conflux',
])
const theme = './web/h3-theme'
const randomTown = -1
function crestPath(town, factionId) {
  if (town === 'goonk') return `${theme}/lobby/goonk-castle.webp`
  if (towns.has(town)) return `./web/town/${town}/structures/castle.webp`
  return Number(factionId) === randomTown
    ? `${theme}/random-castle.svg`
    : `${theme}/town-fort.png`
}
export function factionArtPaths({ id: factionId, key } = {}) {
  const town = key?.split(':').at(-1)
  const backdrop =
    town === 'goonk' || towns.has(town)
      ? `${theme}/lobby/${town}.webp`
      : `${theme}/stone.png`
  return [backdrop, crestPath(town, factionId)]
}
export function factionArt(faction, missing = new Set()) {
  const [backdrop, crest] = factionArtPaths(faction)
  const image = (path, attributes = '') =>
    missing.has(path) ? '' : `<img${attributes} src="${path}" alt="">`
  return `<figure class="lobby-faction-art">${image(backdrop)}${image(crest, ' class="lobby-castle-symbol"')}</figure>`
}
