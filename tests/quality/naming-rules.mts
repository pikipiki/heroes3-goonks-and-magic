const constantName = /^[A-Z][A-Z\d]*(?:_[A-Z\d]+)*$/u
const functionName = /^[a-z][A-Za-z\d]*$/u
const functionOrComponent = /^[A-Za-z][A-Za-z\d]*$/u
const componentFile = /\.tsx$/u
const hookFile = /(?:^|\/)src\/hooks\/[^/]+\.tsx?$/u
const hookName = /^use[A-Z]/u
const collections = /^(?:Set|Map|RegExp)$/u

const isData: <
  T extends {
    type: string
    expressions: readonly T[]
    name: string
    argument: T
    left: T
    right: T
    elements: readonly T[]
    properties: readonly { value: T }[]
    expression: T
    callee: { name: string; property?: { name: string } }
    arguments: readonly T[]
  },
>(
  node: T,
) => boolean = (node) => {
  switch (node?.type) {
    case 'Literal':
      return true
    case 'TemplateLiteral':
      return node.expressions.every(isData)
    case 'Identifier':
      return constantName.test(node.name)
    case 'UnaryExpression':
      return isData(node.argument)
    case 'BinaryExpression':
      return isData(node.left) && isData(node.right)
    case 'ArrayExpression':
      return node.elements.every(isData)
    case 'ObjectExpression':
      return node.properties.every(({ value }) => isData(value))
    case 'TSSatisfiesExpression':
      return isData(node.expression)
    case 'NewExpression':
      return collections.test(node.callee.name) && isFilled(node)
    case 'CallExpression':
      return node.callee.property?.name === 'freeze' && isFilled(node)
    default:
      return false
  }
}

const isFilled: <
  T extends {
    type: string
    expressions: readonly T[]
    name: string
    argument: T
    left: T
    right: T
    elements: readonly T[]
    properties: readonly { value: T }[]
    expression: T
    callee: { name: string; property?: { name: string } }
    arguments: readonly T[]
  },
>(node: {
  arguments: readonly T[]
}) => boolean = ({ arguments: values }) =>
  values.length > 0 && values.every(isData)

export const constantNames = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { constant: 'Name an immutable constant in UPPER_SNAKE_CASE' },
  },
  create: (context: {
    filename: string
    report(descriptor: { node: unknown; messageId: string }): void
  }) => ({
    ':matches(Program, ExportNamedDeclaration) > VariableDeclaration[kind="const"] > VariableDeclarator[id.type="Identifier"]':
      ({
        id: node,
        init,
      }: {
        id: { name: string }
        init: Parameters<typeof isData>[0]
      }) => {
        if (isData(init) && !constantName.test(node.name))
          context.report({ node, messageId: 'constant' })
      },
  }),
}

export const functionNames = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      function: 'Name a function in camelCase and a component in PascalCase',
    },
  },
  create(context: {
    filename: string
    report(descriptor: { node: unknown; messageId: string }): void
  }) {
    const allowed = componentFile.test(context.filename)
      ? functionOrComponent
      : functionName

    const check: (node: { name: string }) => void = (node) => {
      if (!allowed.test(node.name))
        context.report({ node, messageId: 'function' })
    }

    return {
      'FunctionDeclaration > Identifier.id': check,
      'VariableDeclarator[init.type=/^(?:ArrowFunction|Function)Expression$/] > Identifier.id':
        check,
    }
  },
}

export const hookNames = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { hook: 'Name a React hook use followed by PascalCase' },
  },
  create: (context: {
    filename: string
    report(descriptor: { node: unknown; messageId: string }): void
  }) => ({
    'ExportNamedDeclaration > FunctionDeclaration > Identifier.id': (node: {
      name: string
    }) => {
      if (hookFile.test(context.filename) && !hookName.test(node.name))
        context.report({ node, messageId: 'hook' })
    },
  }),
}

export const groupedTypeImports = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { group: 'Keep every import type together after the others' },
  },
  create: (context: {
    filename: string
    report(descriptor: { node: unknown; messageId: string }): void
  }) => ({
    Program({
      body,
    }: {
      body: readonly { type: string; importKind?: string }[]
    }) {
      const imports = body.filter(({ type }) => type === 'ImportDeclaration')
      const first = imports.findIndex(({ importKind }) => importKind === 'type')
      if (first < 0) return

      for (const node of imports.slice(first))
        if (node.importKind !== 'type')
          context.report({ node, messageId: 'group' })
    },
    'ImportDeclaration[importKind="value"] > ImportSpecifier[importKind="type"]':
      (node: { type: string }) => context.report({ node, messageId: 'group' }),
  }),
}
