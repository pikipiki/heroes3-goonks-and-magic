const functions = /^(?:Arrow)?FunctionExpression$/u
const componentFile =
  /(?:^|\/)src\/(?:components|containers|pages|providers)\/(?!.*\.(?:test|stories)\.).+\.tsx$/u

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
