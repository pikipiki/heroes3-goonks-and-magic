import type { BlessingName, SpellShape } from './spells.types.mjs'

const LEAD = 0.3
const DUSK = 0.66
const SOFT_LAMP = { reach: 330, force: 0.7 }
const DOME: SpellShape = {
  reach: 'troops',
  lead: LEAD,
  dim: DUSK,
  bodies: [
    { kind: 'dome', size: [50, 66, 50], start: [0, 34, 0], life: 1.35 },
    { kind: 'circle', size: [58, 0, 58], life: 1.4, turn: 1 },
    { kind: 'wave', size: [100, 0, 100], life: 0.6, force: 0.7 },
  ],
  grains: [
    {
      kind: 'spark',
      count: 36,
      life: 1.1,
      size: 2.4,
      spread: 48,
      upward: 76,
      during: 0.5,
      turn: 1.6,
    },
  ],
  lamps: [{ start: [0, 60, 0], life: 1.5, ...SOFT_LAMP }],
}

const AURA: SpellShape = {
  reach: 'troops',
  lead: LEAD,
  dim: DUSK,
  bodies: [
    { kind: 'wave', size: [104, 0, 104], count: 2, later: 0.3, life: 0.8 },
    { kind: 'circle', size: [50, 0, 50], life: 1.5, turn: 1, force: 0.35 },
  ],
  grains: [
    {
      kind: 'spark',
      count: 54,
      life: 1.1,
      size: 2.1,
      spread: 44,
      tall: 20,
      upward: 84,
      during: 0.7,
      turn: 1.8,
    },
  ],
  lamps: [{ start: [0, 60, 30], life: 1.6, ...SOFT_LAMP }],
}

const GRACE: SpellShape = {
  ...AURA,
  grains: [
    {
      kind: 'spark',
      count: 60,
      life: 1,
      size: 2.3,
      start: [0, 92, 0],
      spread: 30,
      upward: -84,
      during: 0.8,
      turn: 1.1,
    },
  ],
}

export const BLESSING_SHAPES: Readonly<Record<BlessingName, SpellShape>> = {
  dome: DOME,
  aura: AURA,
  grace: GRACE,
  fireDome: {
    ...AURA,
    bodies: [
      ...AURA.bodies,
      {
        kind: 'flame',
        size: [13, 24, 13],
        start: [0, 12, 0],
        count: 8,
        ring: 48,
        later: 0.05,
        life: 0.9,
      },
    ],
  },
  blessing: {
    reach: 'troops',
    lead: LEAD,
    dim: DUSK,
    bodies: [
      {
        kind: 'column',
        size: [24, 270, 40],
        life: 1.35,
        turn: 0.5,
        force: 0.7,
      },
      { kind: 'column', size: [12, 270, 19], life: 1.2, turn: -0.8 },
      { kind: 'circle', size: [52, 0, 52], life: 1.45, turn: 0.9 },
    ],
    grains: [
      {
        kind: 'spark',
        count: 50,
        life: 1.2,
        size: 2.7,
        start: [0, 118, 0],
        spread: 32,
        upward: -72,
        during: 0.7,
        turn: 1.3,
      },
    ],
    lamps: [{ start: [0, 100, 0], life: 1.6, ...SOFT_LAMP }],
  },
  rebirth: {
    reach: 'troops',
    lead: LEAD,
    dim: 0.5,
    bodies: [
      { kind: 'column', size: [38, 440, 26], life: 1.7, turn: 0.5, force: 0.8 },
      { kind: 'column', size: [18, 440, 11], life: 1.6, turn: -0.9 },
      { kind: 'circle', size: [66, 0, 66], life: 1.8, turn: 1.1, force: 1.2 },
      { kind: 'wave', size: [150, 0, 150], count: 2, later: 0.35, life: 0.8 },
    ],
    grains: [
      {
        kind: 'spark',
        count: 84,
        life: 1.4,
        size: 2.9,
        spread: 34,
        upward: 128,
        during: 1,
        turn: 1.7,
      },
    ],
    lamps: [
      { start: [0, 110, 0], reach: 520, force: 1.1, life: 1.9 },
      { start: [0, 20, 0], reach: 230, force: 0.6, life: 1.8 },
    ],
  },
  healing: {
    reach: 'troops',
    lead: LEAD,
    dim: DUSK,
    bodies: [
      { kind: 'column', size: [34, 100, 30], life: 1.2, turn: 1.4, force: 0.7 },
      { kind: 'wave', size: [78, 0, 78], count: 3, later: 0.2, life: 0.7 },
      { kind: 'circle', size: [46, 0, 46], life: 1.3, turn: 1 },
    ],
    grains: [
      {
        kind: 'spark',
        count: 60,
        life: 1.2,
        size: 3,
        spread: 30,
        upward: 100,
        during: 0.7,
        turn: 2.4,
      },
    ],
    lamps: [
      {
        start: [0, 116, 0],
        path: [0, -106, 0],
        arrival: 1,
        life: 1.4,
        ...SOFT_LAMP,
      },
    ],
  },
}
