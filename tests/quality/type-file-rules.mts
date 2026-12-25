import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

const MODULE_FILE =
  /(?:^|\/)src\/(?:browser|scripts|hooks|utils|i18n)\/(?!.*\.(?:d|test|types)\.).+\.m?ts$/u
const READ_FROM_VALUE = /\btypeof\b/u

function checkModuleTypes(
  context: Readonly<TSESLint.RuleContext<'separate', []>>,
): TSESLint.RuleListener {
  function checkType(node: TSESTree.Node): void {
    if (!READ_FROM_VALUE.test(context.sourceCode.getText(node))) {
      context.report({ node, messageId: 'separate' })
    }
  }

  if (!MODULE_FILE.test(context.filename)) {
    return {}
  }

  return {
    TSInterfaceDeclaration: checkType,
    TSTypeAliasDeclaration: checkType,
  }
}

export const typesInOwnFile: TSESLint.RuleModule<'separate'> = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      separate: 'Move this type to the .types file beside the module',
    },
  },
  create: checkModuleTypes,
}
