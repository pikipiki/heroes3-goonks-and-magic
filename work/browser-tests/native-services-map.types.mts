export interface Place {
  type: string
  subtype: string
  instanceName: string
  x: number
  y: number
  l: number
  template: Record<string, unknown>
  options: Record<string, unknown>
}

export interface MapObject {
  type: string
  instanceName?: string
}

export interface Troop {
  type: string
  amount: number
}
