import type { SPELL_LOOKS } from './spell-looks.mjs'
import type {
  Colour,
  DayLight,
  Lamp,
  ReliefQuality,
  Vector,
} from '../contracts/relief.types.mjs'
import type { SpellArt, StagedArt } from './art/spell-art.types.mjs'
import type { BattleReading } from '../contracts/battle.types.mjs'

export type BodyKind =
  | 'rock'
  | 'flame'
  | 'crystal'
  | 'dome'
  | 'column'
  | 'bolt'
  | 'wave'
  | 'scorch'
  | 'circle'
  | 'comet'

export type GrainKind = 'spark' | 'smoke' | 'fleck'
export type SpellTint = 'main' | 'bright' | 'dark' | 'stone' | 'smoke'

export type ShapeName =
  | 'comet'
  | 'frostComet'
  | 'lightning'
  | 'chain'
  | 'implosion'
  | 'frostRing'
  | 'fireball'
  | 'inferno'
  | 'meteors'
  | 'ripple'
  | 'judgement'
  | 'armageddon'
  | 'quake'
  | 'cloud'
  | 'dome'
  | 'aura'
  | 'grace'
  | 'fireDome'
  | 'blessing'
  | 'rebirth'
  | 'healing'
  | 'curse'
  | 'stone'
  | 'rage'
  | 'swirl'
  | 'mind'
  | 'summon'

interface Copies {
  readonly count?: number
  readonly ring?: number
  readonly scatter?: number
  readonly later?: number
  readonly gather?: number
}

export interface BodyRecipe extends Copies {
  readonly kind: BodyKind
  readonly size: Vector
  readonly life: number
  readonly start?: Vector
  readonly path?: Vector
  readonly lean?: number
  readonly birth?: number
  readonly arrival?: number
  readonly turn?: number
  readonly force?: number
  readonly tint?: SpellTint
}

export interface GrainRecipe {
  readonly kind: GrainKind
  readonly count: number
  readonly life: number
  readonly size: number
  readonly start?: Vector
  readonly spread?: number
  readonly tall?: number
  readonly outward?: number
  readonly upward?: number
  readonly gravity?: number
  readonly drag?: number
  readonly birth?: number
  readonly during?: number
  readonly turn?: number
  readonly stretch?: number
  readonly tint?: SpellTint
}

export interface LampRecipe {
  readonly start: Vector
  readonly path?: Vector
  readonly arrival?: number
  readonly reach: number
  readonly force: number
  readonly birth?: number
  readonly life: number
}

export interface SpellShape {
  readonly reach: 'troops' | 'area' | 'field'
  readonly lead: number
  readonly dim: number
  readonly bodies: readonly BodyRecipe[]
  readonly grains: readonly GrainRecipe[]
  readonly lamps: readonly LampRecipe[]
  readonly hasArcs?: boolean
}

export interface SpellLook {
  readonly shape: ShapeName
  readonly colour: Colour
}

export type SpellName = keyof typeof SPELL_LOOKS

export interface StagedSpell {
  readonly shape: SpellShape
  readonly colour: Colour
  readonly struck: number
  readonly places: readonly Vector[]
  readonly drawing: SpellArt | undefined
}

export interface SpellPack {
  readonly solids: Float32Array
  readonly glows: Float32Array
  readonly grains: Float32Array
}

export interface SpellScene {
  readonly pack: SpellPack
  readonly moment: number
  readonly arts: readonly StagedArt[]
}

export interface SpellMoment {
  readonly time: number
  readonly quality: ReliefQuality
}

export interface SpellStage {
  readonly follow: (
    cast: BattleReading['spell'],
    moment: SpellMoment,
  ) => SpellScene | undefined
  readonly lamps: (time: number) => readonly Lamp[]
  readonly dimmed: (light: DayLight, time: number) => DayLight
}

export interface EffectSight {
  readonly lamps: readonly Lamp[]
  readonly cards: Float32Array
}

export interface EffectBox {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

export interface SpellPasses {
  readonly warm: () => void
  readonly draw: (scene: SpellScene) => void
  readonly drawCards: (numbers: Float32Array, effects: WebGLTexture) => void
}

export type BlastName = Extract<
  ShapeName,
  'frostRing' | 'fireball' | 'inferno' | 'quake'
>

export type BlessingName = Extract<
  ShapeName,
  'dome' | 'aura' | 'grace' | 'fireDome' | 'blessing' | 'rebirth' | 'healing'
>

export type BoltName = Extract<
  ShapeName,
  'lightning' | 'chain' | 'comet' | 'frostComet' | 'implosion' | 'judgement'
>

export type CharmName = Extract<
  ShapeName,
  'curse' | 'stone' | 'rage' | 'swirl' | 'mind' | 'summon'
>

export type GloomName = Extract<ShapeName, 'ripple' | 'cloud'>

export type MeteorName = Extract<ShapeName, 'meteors' | 'armageddon'>
