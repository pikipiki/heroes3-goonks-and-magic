interface Coordinates {
  x: number
  y: number
  z: number
}
interface MapObject {
  type: number
  subtype: number
  position: Coordinates
}
interface NewObject extends MapObject {
  poN: number
  flag: string
}
export interface ReplacementRule {
  sourceType: number
  sourceSubtype: number
  percentage: number
  xOffset: number
  enabled: boolean
}
export interface ReplacementPlan {
  id: string
  enabled: boolean
  conditions: { randomMap: boolean | null }
  rules: ReplacementRule[]
  targetType: number
  targetSubtype: number
}
export interface ReplacementContext {
  day?: number
  firstPlayer?: boolean
  randomMap?: boolean
  enabled?: boolean
}
export interface MapAdapter<Cursor> {
  width: number
  countType(type: number): number
  resetSearch(): void
  findNextType(type: number): Cursor
  randomInt(minimum: number, maximum: number): number
  getObject(cursor: Cursor): MapObject | null | undefined
  replaceObject(cursor: Cursor, object: NewObject): void
  setSearchPosition(position: Coordinates): void
}
export interface ReplacementCount {
  replaced: number
  draws: number
}
