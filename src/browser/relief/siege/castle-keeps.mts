import { blockOf, gableOf, towerOf } from './keep-pieces.mjs'
import type { CastleName } from '../contracts/siege.types.mjs'
import type { KeepShape } from './castle-shape.types.mjs'

const CASTLE: KeepShape = {
  blocks: [
    blockOf([905, 322], [58, 96], [-3, 146], {
      hasCrest: true,
      columns: 7,
      openings: [44, 96],
    }),
    blockOf([890, 268], [36, 30], [140, 206], {
      hasCrest: true,
      columns: 3,
      openings: [160],
    }),
    blockOf([846, 268], [2, 9], [92, 138], { paint: 'roof' }),
    blockOf([846, 392], [2, 9], [92, 138], { paint: 'roof' }),
  ],
  towers: [
    towerOf('gate', [842, 238], [20, 178]),
    towerOf('gate', [842, 406], [20, 168]),
    towerOf('tower', [950, 238], [19, 250], true),
    towerOf('tower', [938, 398], [22, 318], true),
    towerOf('tower', [975, 322], [17, 206]),
  ],
}

const RAMPART: KeepShape = {
  blocks: [
    blockOf([912, 322], [64, 108], [-3, 74], {
      flare: -4,
      columns: 6,
      openings: [36],
    }),
    blockOf([912, 322], [68, 110], [72, 92], { paint: 'timber', flare: 5 }),
    blockOf([914, 316], [54, 72], [90, 156], {
      paint: 'timber',
      columns: 5,
      openings: [108],
    }),
  ],
  gables: [
    gableOf([910, 306], [66, 74], [152, 112]),
    gableOf([900, 236], [62, 44], [92, 78]),
    gableOf([900, 408], [62, 40], [92, 62]),
  ],
  towers: [
    towerOf('turret', [838, 270], [19, 112]),
    towerOf('turret', [838, 384], [19, 104], true),
  ],
}

const TOWER: KeepShape = {
  blocks: [
    blockOf([905, 322], [44, 70], [-3, 96], {
      hasCrest: true,
      columns: 5,
      openings: [44],
    }),
  ],
  towers: [
    towerOf('turret', [905, 316], [25, 370], true),
    towerOf('turret', [932, 356], [20, 312]),
    towerOf('turret', [880, 286], [19, 268]),
    towerOf('turret', [936, 270], [16, 226]),
    towerOf('turret', [876, 368], [17, 198]),
    towerOf('turret', [900, 402], [16, 244]),
    towerOf('turret', [910, 236], [14, 158]),
    towerOf('tower', [872, 244], [24, 122]),
    towerOf('tower', [880, 420], [20, 138]),
  ],
}

const INFERNO: KeepShape = {
  blocks: [
    blockOf([915, 322], [46, 82], [-3, 196], {
      hasCrest: true,
    }),
    blockOf([868, 322], [3, 42], [126, 186], { paint: 'trim' }),
    blockOf([866, 322], [2, 30], [132, 178], {
      columns: 5,
      openings: [134, 156],
    }),
  ],
  towers: [
    towerOf('turret', [905, 238], [29, 322], true),
    towerOf('turret', [905, 406], [29, 302], true),
    towerOf('turret', [946, 268], [20, 270]),
    towerOf('turret', [946, 380], [20, 246]),
    towerOf('gate', [852, 262], [25, 122]),
    towerOf('gate', [852, 390], [25, 116]),
  ],
}

const NECROPOLIS: KeepShape = {
  blocks: [
    blockOf([905, 340], [48, 62], [-3, 168], {
      hasCrest: true,
      columns: 4,
      openings: [40, 106],
    }),
    blockOf([912, 340], [34, 44], [164, 262], {
      hasCrest: true,
      columns: 4,
      openings: [184, 216],
    }),
    blockOf([890, 238], [24, 46], [-3, 92], {
      hasCrest: true,
      columns: 3,
      openings: [44],
    }),
  ],
  gables: [gableOf([912, 340], [30, 34], [262, 40])],
  towers: [
    towerOf('turret', [912, 340], [18, 340], true),
    towerOf('turret', [880, 302], [9, 278]),
    towerOf('turret', [880, 378], [9, 278]),
    towerOf('turret', [944, 302], [9, 286]),
    towerOf('turret', [944, 378], [9, 286]),
    towerOf('turret', [858, 402], [14, 190]),
    towerOf('turret', [868, 212], [17, 118]),
    towerOf('turret', [868, 270], [17, 126]),
  ],
}

const DUNGEON: KeepShape = {
  blocks: [
    blockOf([915, 322], [58, 88], [-3, 78], {
      flare: -8,
      hasCrest: true,
      columns: 6,
      openings: [32],
    }),
  ],
  towers: [
    towerOf('tower', [920, 322], [74, 208]),
    towerOf('tower', [924, 322], [46, 292]),
    towerOf('turret', [926, 322], [28, 352], true),
    towerOf('turret', [862, 254], [20, 172]),
    towerOf('turret', [862, 398], [20, 164]),
    towerOf('turret', [968, 240], [22, 196]),
    towerOf('turret', [968, 404], [22, 188]),
  ],
}

const STRONGHOLD: KeepShape = {
  blocks: [
    blockOf([910, 322], [56, 104], [-3, 88], {
      hasCrest: true,
      columns: 6,
      openings: [40],
    }),
    blockOf([920, 322], [46, 58], [84, 150], {
      hasCrest: true,
      columns: 4,
      openings: [104],
    }),
    blockOf([930, 322], [32, 32], [146, 192], { hasCrest: true }),
    blockOf([858, 322], [8, 104], [82, 92], { paint: 'timber' }),
    blockOf([872, 322], [6, 58], [142, 154], { paint: 'timber' }),
  ],
  towers: [
    towerOf('tower', [906, 226], [27, 252], true),
    towerOf('tower', [906, 418], [27, 240], true),
    towerOf('turret', [866, 262], [17, 122]),
    towerOf('turret', [866, 396], [17, 118]),
  ],
  tusks: [
    { across: 838, away: 286 },
    { across: 838, away: 300 },
    { across: 838, away: 372 },
    { across: 838, away: 386 },
  ],
}

const FORTRESS: KeepShape = {
  blocks: [
    blockOf([930, 322], [112, 124], [-3, 48], { flare: -5, hasCrest: true }),
    blockOf([932, 322], [92, 102], [46, 88], {
      flare: -5,
      columns: 7,
      openings: [58],
    }),
    blockOf([934, 322], [73, 82], [86, 126], {
      flare: -5,
      columns: 6,
      openings: [97],
    }),
    blockOf([936, 322], [55, 62], [124, 162], {
      flare: -5,
      columns: 4,
      openings: [134],
    }),
    blockOf([938, 322], [38, 43], [160, 196], {
      flare: -4,
      columns: 3,
      openings: [169],
    }),
    blockOf([940, 322], [24, 26], [194, 226], { flare: -3, hasCrest: true }),
    blockOf([930, 322], [110, 122], [44, 49], { paint: 'trim' }),
    blockOf([932, 322], [90, 100], [84, 89], { paint: 'trim' }),
    blockOf([934, 322], [71, 80], [122, 127], { paint: 'trim' }),
    blockOf([936, 322], [53, 60], [158, 163], { paint: 'trim' }),
    blockOf([938, 322], [36, 41], [192, 197], { paint: 'trim' }),
    blockOf([818, 276], [11, 8], [4, 44]),
    blockOf([840, 276], [11, 8], [44, 84]),
    blockOf([861, 276], [11, 8], [82, 122]),
    blockOf([881, 276], [11, 8], [118, 158]),
    blockOf([900, 276], [11, 8], [152, 192]),
    blockOf([916, 276], [11, 8], [182, 222]),
    blockOf([818, 368], [11, 8], [4, 44]),
    blockOf([840, 368], [11, 8], [44, 84]),
    blockOf([861, 368], [11, 8], [82, 122]),
    blockOf([881, 368], [11, 8], [118, 158]),
    blockOf([900, 368], [11, 8], [152, 192]),
    blockOf([916, 368], [11, 8], [182, 222]),
  ],
  towers: [
    towerOf('turret', [836, 226], [20, 86]),
    towerOf('turret', [836, 418], [20, 86]),
  ],
}

const CONFLUX: KeepShape = {
  blocks: [
    blockOf([910, 322], [52, 84], [-3, 84], {
      hasCrest: true,
      columns: 6,
      openings: [38],
    }),
    blockOf([914, 322], [38, 52], [82, 122], { hasCrest: true }),
  ],
  towers: [
    towerOf('gate', [908, 322], [40, 138]),
    towerOf('turret', [944, 322], [15, 330], true),
    towerOf('turret', [872, 236], [20, 152]),
    towerOf('turret', [872, 408], [20, 146]),
    towerOf('tower', [950, 244], [15, 246]),
    towerOf('tower', [950, 400], [15, 236]),
    towerOf('gate', [866, 284], [11, 104]),
    towerOf('gate', [866, 362], [11, 104]),
  ],
}

export const CASTLE_KEEPS: Readonly<Record<CastleName, KeepShape>> = {
  castle: CASTLE,
  rampart: RAMPART,
  tower: TOWER,
  inferno: INFERNO,
  necropolis: NECROPOLIS,
  dungeon: DUNGEON,
  stronghold: STRONGHOLD,
  fortress: FORTRESS,
  conflux: CONFLUX,
}
