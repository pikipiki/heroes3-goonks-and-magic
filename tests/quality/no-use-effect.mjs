import {getStaticValue} from '@eslint-community/eslint-utils';

const hookName = 'useEffect';

export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      effect: 'Use event handlers, derived state, or an external store instead of useEffect.',
    },
  },
  create(context) {
    const reportedPositions = new Set();
    const report = (node) => {
      const position = node.range[0];
      if (reportedPositions.has(position)) return;
      reportedPositions.add(position);
      context.report({node, messageId: 'effect'});
    };
    const reportProperty = (node) => {
      if (node.type === 'Identifier' && node.name === hookName) return;
      if (getStaticValue(node, context.sourceCode.getScope(node))?.value === hookName) report(node);
    };

    return {
      'Identifier[name="useEffect"]': report,
      'MemberExpression[computed=true]'(node) {
        reportProperty(node.property);
      },
      ':matches(Property, MethodDefinition, PropertyDefinition):matches([computed=true], [key.type="Literal"])'(node) {
        reportProperty(node.key);
      },
      'ImportSpecifier[imported.type="Literal"]'(node) {
        reportProperty(node.imported);
      },
      'ExportSpecifier[local.type="Literal"]'(node) {
        reportProperty(node.local);
      },
      'ExportSpecifier[exported.type="Literal"]'(node) {
        reportProperty(node.exported);
      },
    };
  },
};
