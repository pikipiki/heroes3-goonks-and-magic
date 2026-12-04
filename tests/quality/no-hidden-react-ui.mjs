import {getPropertyName, getStaticValue} from '@eslint-community/eslint-utils';
import {isHiddenDeclaration} from './dom-visibility.mjs';

function isFilePicker(context, node) {
  const openingElement = context.sourceCode.getAncestors(node).findLast((ancestor) =>
    ancestor.type === 'JSXOpeningElement');
  return openingElement?.name.name === 'Input' && openingElement.attributes.some((attribute) =>
    attribute.type === 'JSXAttribute' && attribute.name.name === 'type' && attribute.value?.value === 'file');
}

export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: {hide: 'Render this UI conditionally so React removes it when inactive.'},
  },
  create(context) {
    const report = (node) => context.report({node, messageId: 'hide'});
    const staticValue = (node) => getStaticValue(node, context.sourceCode.getScope(node));
    return {
      'JSXAttribute[name.name="hidden"]'(node) {
        const expression = node.value?.expression;
        if (expression && staticValue(expression)?.value === false) return;
        report(node);
      },
      'JSXAttribute:matches([name.name="sx"], [name.name="style"]) Property'(node) {
        const property = getPropertyName(node, context.sourceCode.getScope(node));
        const value = staticValue(node.value)?.value;
        const values = value && typeof value === 'object' ? Object.values(value) : [value];
        if (!values.some((entry) => isHiddenDeclaration(property, entry))) return;
        if (property === 'display' && value === 'none' && isFilePicker(context, node)) return;
        report(node);
      },
    };
  },
};
