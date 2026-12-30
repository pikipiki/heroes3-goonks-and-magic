export type ReliefQuality = 'light' | 'high'
export type Vector = readonly [across: number, upward: number, away: number]
export type Colour = readonly [red: number, green: number, blue: number]

export interface ScreenPoint {
  readonly x: number
  readonly y: number
}

export interface PictureArea extends ScreenPoint {
  readonly w: number
  readonly h: number
}

export interface CameraFrame {
  readonly place: Vector
  readonly right: Vector
  readonly upward: Vector
  readonly forward: Vector
  readonly lens: ScreenPoint
  readonly shift: ScreenPoint
}

export interface Lamp {
  readonly place: Vector
  readonly reach: number
  readonly colour: Colour
}

export interface DayLight {
  readonly towardsSun: Vector
  readonly sunColour: Colour
  readonly shadeColour: Colour
  readonly skyColour: Colour
  readonly hazeColour: Colour
  readonly night: number
}

export interface SceneItem {
  readonly name: string
  readonly place: Vector
  readonly scale: number
  readonly picture: string
  readonly area: PictureArea
  readonly mirrored: boolean
  readonly opacity: number
  readonly outline: number
}

export interface SceneDescription {
  readonly camera: CameraFrame
  readonly light: DayLight
  readonly lamps: readonly Lamp[]
  readonly items: readonly SceneItem[]
  readonly meshes: readonly string[]
  readonly alwaysVisible: readonly string[]
}

export interface SceneMoment {
  readonly time: number
  readonly elapsed: number
  readonly tilt: ScreenPoint
  readonly quality: ReliefQuality
}

export interface ReliefScreen<State> {
  readonly describe: (state: State, moment: SceneMoment) => SceneDescription
  readonly pick: (
    point: ScreenPoint,
    scene: SceneDescription,
  ) => string | undefined
}
