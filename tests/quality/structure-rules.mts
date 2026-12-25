import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

type StructureRule<Message extends string> = TSESLint.RuleModule<Message>
type StructureContext<Message extends string> = Readonly<
  TSESLint.RuleContext<Message, []>
>

const FUNCTION_VALUES = /^(?:Arrow)?FunctionExpression$/u
const COMPONENT_FILE =
  /(?:^|\/)src\/(?:components|containers|pages|providers)\/(?!.*\.(?:test|stories)\.).+\.tsx$/u

const TYPES_FILE = /\.types\.m?ts$/u
const TYPE_STATEMENTS =
  /^(?:ImportDeclaration:type|TSInterfaceDeclaration|TSTypeAliasDeclaration)$/u

function checkObjectValues(
  context: StructureContext<'named'>,
): TSESLint.RuleListener {
  function checkValue({ value: node }: TSESTree.Property): void {
    if (FUNCTION_VALUES.test(node.type)) {
      context.report({ node, messageId: 'named' })
    }
  }

  return { 'ObjectExpression > Property': checkValue }
}

export const namedFunctions: StructureRule<'named'> = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      named: 'Declare the function first, then give its name to the object',
    },
  },
  create: checkObjectValues,
}

function checkComponentTypes(
  context: StructureContext<'beside'>,
): TSESLint.RuleListener {
  function refuseType(node: TSESTree.Node): void {
    context.report({ node, messageId: 'beside' })
  }

  if (!COMPONENT_FILE.test(context.filename)) {
    return {}
  }

  return {
    TSInterfaceDeclaration: refuseType,
    TSTypeAliasDeclaration: refuseType,
  }
}

export const typesBesideComponent: StructureRule<'beside'> = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      beside: 'Move this type to the .types.ts file beside the component',
    },
  },
  create: checkComponentTypes,
}

function statementKind(node: TSESTree.Node): string {
  if (node.type === 'ImportDeclaration') {
    return `${node.type}:${node.importKind}`
  }

  return 'declaration' in node && node.declaration
    ? node.declaration.type
    : node.type
}

function checkTypesFile(
  context: StructureContext<'types'>,
): TSESLint.RuleListener {
  function checkStatements({ body }: TSESTree.Program): void {
    for (const node of body) {
      if (!TYPE_STATEMENTS.test(statementKind(node))) {
        context.report({ node, messageId: 'types' })
      }
    }
  }

  return TYPES_FILE.test(context.filename) ? { Program: checkStatements } : {}
}

export const onlyTypes: StructureRule<'types'> = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { types: 'Keep only types in a .types.ts file' },
  },
  create: checkTypesFile,
}

const WITHIN_CALL = 'CallExpression[callee.name="within"]'

function checkQueryWrappers(
  context: StructureContext<'direct'>,
): TSESLint.RuleListener {
  function refuseWrapper(node: TSESTree.Node): void {
    context.report({ node, messageId: 'direct' })
  }

  return {
    [`ArrowFunctionExpression > ${WITHIN_CALL}.body`]: refuseWrapper,
    [`:function > BlockStatement[body.length=1] > ReturnStatement > ${WITHIN_CALL}`]:
      refuseWrapper,
  }
}

export const directQueries: StructureRule<'direct'> = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { direct: 'Write within(…) where the query is read' },
  },
  create: checkQueryWrappers,
}
