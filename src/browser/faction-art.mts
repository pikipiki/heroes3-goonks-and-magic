export interface FactionIdentity {
  readonly id?: unknown
  readonly key?: string | undefined
}

const towns = new Set<string | undefined>([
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

export function factionArtPaths({ id: factionId, key }: FactionIdentity = {}): [
  backdrop: string,
  crest: string,
] {
  const town = key?.split(':').at(-1)
  const backdrop =
    town === 'goonk' || towns.has(town)
      ? './web/h3-theme/lobby/' + town + '.webp'
      : './web/h3-theme/stone.png'
  const crest =
    town === 'goonk'
      ? './web/h3-theme/lobby/goonk-castle.webp'
      : towns.has(town)
        ? './web/town/' + town + '/structures/castle.webp'
        : Number(factionId) === -1
          ? './web/h3-theme/random-castle.svg'
          : './web/h3-theme/town-fort.png'
  return [backdrop, crest]
}

export function factionArt(
  faction?: FactionIdentity,
  missing: ReadonlySet<string> = new Set(),
): string {
  const [backdrop, crest] = factionArtPaths(faction)
  const image = (path: string, className = ''): string =>
    missing.has(path) ? '' : `<img${className} src="${path}" alt="">`
  return `<figure class="lobby-faction-art">${image(backdrop)}${image(crest, ' class="lobby-castle-symbol"')}</figure>`
}
