import type { Node } from 'typescript'

export type ModuleImport = [
  kind: 'type' | 'static' | 'dynamic',
  specifier: string,
]
export type Compiler = Pick<
  typeof import('typescript'),
  | 'ScriptKind'
  | 'ScriptTarget'
  | 'SyntaxKind'
  | 'createSourceFile'
  | 'forEachChild'
  | 'isCallExpression'
  | 'isElementAccessExpression'
  | 'isExportAssignment'
  | 'isExportDeclaration'
  | 'isExternalModuleReference'
  | 'isIdentifier'
  | 'isImportDeclaration'
  | 'isImportEqualsDeclaration'
  | 'isImportTypeNode'
  | 'isJSDocImportTag'
  | 'isLiteralTypeNode'
  | 'isMetaProperty'
  | 'isModuleDeclaration'
  | 'isPropertyAccessExpression'
  | 'isStringLiteral'
  | 'isStringLiteralLike'
>
export type SyntaxNode = Node & { readonly jsDoc?: readonly Node[] }
