import { ObjectBridgeError } from './object-bridge-error.mts'
import type {
  CatalogOptions,
  CatalogRow,
  ObjectIdentity,
  TemplateCatalog,
} from './object-template.types.mts'

function resolved(
  identity: ObjectIdentity | null | undefined,
): identity is ObjectIdentity {
  if (!identity) {
    return false
  }
  const group = typeof identity.group === 'string' && identity.group.length > 0
  const type = typeof identity.type === 'string' && identity.type.length > 0
  return group && type
}

export function compileTemplateCatalog(
  rows: CatalogRow[],
  { resolveObject }: CatalogOptions = {},
): TemplateCatalog {
  if (typeof resolveObject !== 'function') {
    throw new ObjectBridgeError(
      'MISSING_RESOLVER',
      'Explicit native object identity resolver required',
    )
  }
  const definition: TemplateCatalog['definition'] = {}
  const animations = new Set<string>()
  for (const [index, entry] of rows.entries()) {
    if (entry.error || !entry.template) {
      throw new ObjectBridgeError(
        'INVALID_TEMPLATE_ROW',
        'Cannot emit a failed/unconverted template',
        { index },
      )
    }
    const { objectType, objectSubtype } = entry
    const identity = resolveObject(objectType, objectSubtype)
    if (!resolved(identity)) {
      throw new ObjectBridgeError(
        'UNRESOLVED_OBJECT',
        'Cannot resolve original object type/subtype',
        { objectType, objectSubtype },
      )
    }
    const group = (definition[identity.group] ??= { types: {} })
    const type = (group.types[identity.type] ??= { templates: {} })
    type.templates['eraTemplate' + index] = structuredClone(entry.template)
    animations.add(entry.template.animation)
  }
  const assets = [...animations].sort()
  return { definition, assets }
}
