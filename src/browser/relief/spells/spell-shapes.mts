import { BLAST_SHAPES } from './blast-shapes.mjs'
import { BLESSING_SHAPES } from './blessing-shapes.mjs'
import { BOLT_SHAPES } from './bolt-shapes.mjs'
import { CHARM_SHAPES } from './charm-shapes.mjs'
import { GLOOM_SHAPES } from './gloom-shapes.mjs'
import { METEOR_SHAPES } from './meteor-shapes.mjs'
import type { ShapeName, SpellShape } from './spells.types.mjs'

export const SPELL_SHAPES: Readonly<Record<ShapeName, SpellShape>> = {
  ...BLAST_SHAPES,
  ...BLESSING_SHAPES,
  ...BOLT_SHAPES,
  ...CHARM_SHAPES,
  ...GLOOM_SHAPES,
  ...METEOR_SHAPES,
}
