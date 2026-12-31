import type { GloomName, SpellShape } from './spells.types.mjs'

export const GLOOM_SHAPES: Readonly<Record<GloomName, SpellShape>> = {
  ripple: {
    reach: 'troops',
    lead: 0.3,
    dim: 0.45,
    bodies: [
      { kind: 'wave', size: [130, 0, 130], count: 3, later: 0.16, life: 0.8 },
      { kind: 'column', size: [30, 92, 44], life: 1, turn: -2.4, force: 0.6 },
      { kind: 'scorch', size: [50, 0, 50], life: 2.2, force: 0.2 },
    ],
    grains: [
      {
        kind: 'smoke',
        count: 12,
        life: 1.6,
        size: 25,
        spread: 22,
        outward: 20,
        upward: 44,
        tint: 'dark',
      },
      {
        kind: 'spark',
        count: 34,
        life: 1.2,
        size: 2.6,
        spread: 30,
        upward: 90,
        turn: 2.4,
      },
    ],
    lamps: [{ start: [0, 50, 0], reach: 330, force: 0.7, life: 1.3 }],
  },
  cloud: {
    reach: 'troops',
    lead: 0.25,
    dim: 0.68,
    bodies: [
      { kind: 'circle', size: [46, 0, 46], life: 1.3, turn: -1, force: 0.6 },
    ],
    grains: [
      {
        kind: 'smoke',
        count: 16,
        life: 1.6,
        size: 26,
        spread: 24,
        tall: 40,
        outward: 18,
        upward: 22,
        during: 0.4,
        tint: 'dark',
      },
      {
        kind: 'spark',
        count: 34,
        life: 1.2,
        size: 2.8,
        spread: 30,
        upward: 60,
        during: 0.5,
      },
    ],
    lamps: [{ start: [0, 40, 0], reach: 260, force: 0.6, life: 1.4 }],
  },
}
