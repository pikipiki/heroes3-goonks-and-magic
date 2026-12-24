import {
  array,
  boolean,
  exactOptional,
  nullable,
  number,
  object,
  string,
} from './schema.mjs'

const amount = exactOptional(number())
const flag = exactOptional(boolean())
const text = exactOptional(string())
const pointShape = { x: number(), y: number() }

export const pointSchema = object(pointShape)

export const boxSchema = object({ ...pointShape, w: number(), h: number() })

export const cellSchema = object({
  ...pointShape,
  hex: number(),
  kind: amount,
  reachable: flag,
  spellTarget: flag,
  actionLabel: text,
  siegeTarget: flag,
  siegeWall: flag,
  wallPart: amount,
  wallState: amount,
})

const statsShape = {
  id: amount,
  stackId: amount,
  name: text,
  count: amount,
  health: amount,
  attack: amount,
  defense: amount,
  damageMin: amount,
  damageMax: amount,
  speed: amount,
}

export const spellEffectSchema = object({ name: string(), turns: number() })

const unitShape = {
  ...pointShape,
  ...statsShape,
  enemy: flag,
  occupied: exactOptional(array(number())),
  spellEffects: exactOptional(array(spellEffectSchema)),
  currentHealth: amount,
  maximumHealth: amount,
  canShootAt: flag,
  canMeleeAt: flag,
  attackLosses: exactOptional(
    object({ actor: number(), min: number(), max: number() }),
  ),
  spellEstimate: exactOptional(
    object({ spellId: number(), unitsDelta: number(), hpDelta: number() }),
  ),
  countBounds: exactOptional(boxSchema),
}

export const unitSchema = object(unitShape)

export const targetSchema = object({
  ...unitShape,
  cells: exactOptional(array(pointSchema)),
})

export const cameraSchema = object({
  sequence: amount,
  active: flag,
  kind: text,
  label: text,
  actor: exactOptional(nullable(targetSchema)),
  targets: exactOptional(array(targetSchema)),
  destination: exactOptional(pointSchema),
  path: exactOptional(array(pointSchema)),
  previewPath: exactOptional(array(pointSchema)),
})

export const activeUnitSchema = object({
  ...statsShape,
  key: text,
  commander: flag,
  shooter: flag,
  controlled: flag,
  canHealOrBuff: flag,
  abilities: exactOptional(array(string())),
})

const phaseShape = {
  mode: text,
  round: amount,
  canAct: flag,
  manualControl: flag,
  autoCombat: flag,
  canAutoCombat: flag,
  canQueueAutoCombat: flag,
  tacticsMode: flag,
  canEndTactics: flag,
  canUseMagic: flag,
  canRetreat: flag,
  spellTargeting: flag,
}

export const phaseSchema = object(phaseShape)

export const battleSchema = object({
  ...phaseShape,
  battleCells: exactOptional(array(cellSchema)),
  battleUnits: exactOptional(array(unitSchema)),
  activeStack: amount,
  activeUnit: exactOptional(activeUnitSchema),
  selectedSpell: text,
  selectedSpellId: amount,
  heroSpellCastLimitReached: flag,
  creatureCanCast: flag,
  creatureSpellName: text,
  creatureSpellTargeting: flag,
  focus: exactOptional(pointSchema),
  battleCamera: exactOptional(cameraSchema),
})
