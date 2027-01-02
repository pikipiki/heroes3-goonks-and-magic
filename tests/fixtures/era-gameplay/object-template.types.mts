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

export interface ObjectIdentity {
  group: string
  type: string
}
export interface CatalogOptions {
  resolveObject?: (
    objectType: number,
    objectSubtype: number,
  ) => ObjectIdentity | null | undefined
}

export interface CatalogRow {
  objectType: number
  objectSubtype: number
  template?: ConvertedObject['template']
  error?: unknown
}

export interface TemplateCatalog {
  definition: Record<
    string,
    {
      types: Record<
        string,
        { templates: Record<string, ConvertedObject['template']> }
      >
    }
  >
  assets: string[]
}
