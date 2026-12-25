import { parse } from '@typescript-eslint/parser'

export function isBrowserFacade(source: string, filePath: string): boolean {
  try {
    const { body } = parse(source, { filePath, sourceType: 'module' })
    const isTypeScript = filePath.endsWith('.mts')
    if (body.length === 0) {
      return false
    }

    return body.every((statement) => {
      if (statement.type === 'ImportDeclaration') {
        return isTypeScript && statement.importKind === 'type'
      }

      if (statement.type === 'ExportAllDeclaration') {
        return isTypeScript || statement.exportKind !== 'type'
      }

      if (statement.type !== 'ExportNamedDeclaration') {
        return false
      }

      const hasReexports =
        statement.source !== null && statement.specifiers.length > 0
      if (!hasReexports) {
        return false
      }

      const typesOnly =
        statement.exportKind === 'type' ||
        statement.specifiers.some(
          (specifier) => specifier.exportKind === 'type',
        )

      return isTypeScript || !typesOnly
    })
  } catch {
    return false
  }
}
