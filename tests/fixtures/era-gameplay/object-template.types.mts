export interface TemplateOptions {
  maskBytes?: Uint8Array
  topVisitableObjectIds?: readonly number[]
  animationPrefix?: string
}

export interface TemplateSource {
  line: string
  width: number
  height: number
  mskApplied: boolean
}

export interface ConvertedObject {
  objectType: number
  objectSubtype: number
  category: number
  editorTerrainBits: string
  template: {
    animation: string
    mask: string[]
    visitableFrom: string[]
    allowedTerrains?: string[]
    zIndex: number
  }
  source: TemplateSource
}

export type TemplateFields = [
  animation: string,
  blocked: string,
  visitable: string,
  editor: string,
  terrain: string,
  objectType: string,
  objectSubtype: string,
  category: string,
  priority: string,
]
