const functions = /^(?:Arrow)?FunctionExpression$/u
const componentFile =
  /(?:^|\/)src\/(?:components|containers|pages|providers)\/(?!.*\.(?:test|stories)\.).+\.tsx$/u

const typesFile = /\.types\.ts$/u
const typeStatements =
  /^(?:ImportDeclaration:type|TSInterfaceDeclaration|TSTypeAliasDeclaration)$/u

function checkObjectValues(context) {
  function checkValue({ value: node }) {
    if (functions.test(node.type)) context.report({ node, messageId: 'named' })
  }

  return { 'ObjectExpression > Property': checkValue }
}

export const namedFunctions = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      named: 'Declare the function first, then give its name to the object',
    },
  },
  create: checkObjectValues,
}

function checkComponentTypes(context) {
  function refuseType(node) {
    context.report({ node, messageId: 'beside' })
  }

  if (!componentFile.test(context.filename)) return {}

  return {
    ':matches(TSInterfaceDeclaration, TSTypeAliasDeclaration)': refuseType,
  }
}

export const typesBesideComponent = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      beside: 'Move this type to the .types.ts file beside the component',
    },
  },
  create: checkComponentTypes,
}

function statementKind(node) {
  const { type, importKind } = node.declaration ?? node

  return type === 'ImportDeclaration' ? `${type}:${importKind}` : type
}

function checkTypesFile(context) {
  function checkStatements({ body }) {
    for (const node of body) {
      if (!typeStatements.test(statementKind(node)))
        context.report({ node, messageId: 'types' })
    }
  }

  return typesFile.test(context.filename) ? { Program: checkStatements } : {}
}

export const onlyTypes = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { types: 'Keep only types in a .types.ts file' },
  },
  create: checkTypesFile,
}
