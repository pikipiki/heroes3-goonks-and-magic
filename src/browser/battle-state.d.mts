import type {
  activeUnitSchema,
  battleSchema,
  boxSchema,
  cameraSchema,
  cellSchema,
  phaseSchema,
  pointSchema,
  targetSchema,
  unitSchema,
} from './engine/battle-schema.mjs'
import type { infer as Shape } from './engine/schema-runtime.mjs'

type Received<Value> = Value extends object
  ? { readonly [Key in keyof Value]: Received<Value[Key]> }
  : Value

export type BattlePoint = Received<Shape<typeof pointSchema>>
export type BattleCell = Received<Shape<typeof cellSchema>>
export type BattleBox = Received<Shape<typeof boxSchema>>
export type BattleUnit = Received<Shape<typeof unitSchema>>
export type BattleTarget = Received<Shape<typeof targetSchema>>
export type BattleCamera = Received<Shape<typeof cameraSchema>>
export type ActiveBattleUnit = Received<Shape<typeof activeUnitSchema>>
export type BattlePhaseState = Received<Shape<typeof phaseSchema>>
export type BattleState = Received<Shape<typeof battleSchema>>

export type NativeCommand = (action: number, value: number) => void
