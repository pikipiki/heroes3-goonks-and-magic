export function validateSchema(
  value: unknown,
  schema: object,
  options?: {
    load?: (path: string) => unknown
    document?: unknown
    base?: string
    location?: string
  },
): string[]
export function validateNativeLinks(
  definitions: Readonly<Record<string, object>>,
  options: {
    spellIds: readonly string[]
    artifactIds: readonly string[]
    namespace?: string
    assetExists: (path: string) => boolean
  },
): string[]
