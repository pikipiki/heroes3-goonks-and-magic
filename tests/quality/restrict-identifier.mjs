import {getStaticValue} from '@eslint-community/eslint-utils';

export function restrictIdentifier(identifier, message) {
  const identifiers = new Set(Array.isArray(identifier) ? identifier : [identifier]);
  return {
    meta: {
      type: 'problem',
      schema: [],
      messages: {restricted: message},
    },
    create(context) {
      const reportedPositions = new Set();
      const report = (node) => {
        const [position] = node.range;
        if (reportedPositions.has(position)) return;
        reportedPositions.add(position);
        context.report({node, messageId: 'restricted'});
      };
      const reportProperty = (node) => {
        if (node.type === 'Identifier' && identifiers.has(node.name)) return;
        if (identifiers.has(getStaticValue(node, context.sourceCode.getScope(node))?.value)) report(node);
      };

      return {
        Identifier(node) {
          if (identifiers.has(node.name)) report(node);
        },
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
}
