export interface EighthTownArt {
  readonly file: string
  readonly width: number
  readonly height: number
}

export const eighthTownArt: Readonly<Record<string, EighthTownArt>> = {
  castle: {
    file: 'cathedral-v1.webp',
    width: 256,
    height: 217,
  },
  rampart: {
    file: 'spiritual-fountain-v1.webp',
    width: 256,
    height: 210,
  },
  tower: {
    file: 'dragon-factory-v1.webp',
    width: 256,
    height: 171,
  },
  inferno: {
    file: 'infernal-vortex-v1.webp',
    width: 256,
    height: 219,
  },
  dungeon: {
    file: 'spider-nest-v1.webp',
    width: 256,
    height: 198,
  },
  stronghold: {
    file: 'ziggurat-v1.webp',
    width: 256,
    height: 205,
  },
  fortress: {
    file: 'maelstrom-v1.webp',
    width: 256,
    height: 183,
  },
  conflux: {
    file: 'astral-plane-v1.webp',
    width: 256,
    height: 201,
  },
  necropolis: {
    file: 'dark-cathedral-v1.webp',
    width: 256,
    height: 242,
  },
}
