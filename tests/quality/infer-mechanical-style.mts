import typescript from 'typescript'

import { portableTypeDiagnostic } from './type-diagnostic-paths.mts'

import type { Node, SourceFile, Type, TypeChecker } from 'typescript'

const UNSAFE_TYPE = /\b(?:any|as)\b|!/u

interface Annotation {
  readonly offset: number
  readonly text: string
}

function portableType(
  checker: TypeChecker,
  type: Type,
  context: Node,
): string | undefined {
  const rendered = checker.typeToString(
    type,
    context,
    typescript.TypeFormatFlags.NoTruncation,
  )
  const isSafe = rendered.length > 0 && !UNSAFE_TYPE.test(rendered)
  const isPortable = portableTypeDiagnostic(rendered) === rendered
  const canAnnotate = isSafe && isPortable

  return canAnnotate ? rendered : undefined
}

function styleAnnotation(
  node: Node,
  source: SourceFile,
  checker: TypeChecker,
): Annotation | undefined {
  if (
    typescript.isVariableDeclaration(node) &&
    typescript.isIdentifier(node.name)
  ) {
    const initializer = node.initializer
    const missingAnnotation = !node.type && initializer !== undefined
    if (missingAnnotation && typescript.isArrowFunction(initializer)) {
      const type = checker.getTypeAtLocation(initializer)
      const signature = portableType(checker, type, node)
      const offset = node.name.getEnd()
      if (signature) {
        const text = ': ' + signature

        return { offset, text }
      }
    }
  }

  if (typescript.isFunctionDeclaration(node) && !node.type) {
    const signature = checker.getSignatureFromDeclaration(node)
    if (signature && node.body) {
      const type = checker.getReturnTypeOfSignature(signature)
      const rendered = portableType(checker, type, node)
      const offset = node.body.getStart(source)
      if (rendered) {
        const text = ': ' + rendered + ' '

        return { offset, text }
      }
    }
  }

  return undefined
}

export function inferStyleAnnotations(
  source: SourceFile,
  checker: TypeChecker,
): string {
  const edits: Annotation[] = []

  function collect(node: Node): void {
    const edit = styleAnnotation(node, source, checker)
    if (edit) {
      edits.push(edit)
    }

    typescript.forEachChild(node, collect)
  }

  typescript.forEachChild(source, collect)
  edits.sort((first, second) => second.offset - first.offset)
  let output = source.text
  for (const { offset, text } of edits) {
    output = output.slice(0, offset) + text + output.slice(offset)
  }

  return output
}
