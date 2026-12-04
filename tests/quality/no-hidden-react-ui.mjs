import {getPropertyName, getStaticValue} from '@eslint-community/eslint-utils';
import {isHiddenDeclaration} from './dom-visibility.mjs';

function isFilePicker(context, node) {
  const openingElement = context.sourceCode.getAncestors(node).findLast((ancestor) =>
    ancestor.type === 'JSXOpeningElement');
  return openingElement?.name.name === 'Input' && openingElement.attributes.some((attribute) =>
    attribute.type === 'JSXAttribute' && attribute.name.name === 'type' && attribute.value?.value === 'file');
}

function hidesProperty(property, value, allowFileDisplay) {
  if (allowFileDisplay && property === 'display' && value === 'none') return false;
  const responsive = value && typeof value === 'object' ? Object.values(value) : [value];
  return responsive.some((entry) => isHiddenDeclaration(property, entry));
}

function containsHiddenStyle(style, allowFileDisplay = false) {
  return !!style && typeof style === 'object' && Object.entries(style).some(([property, value]) =>
    hidesProperty(property, value, allowFileDisplay) || containsHiddenStyle(value));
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
    const possibleValues = (node) => {
      if (node.type !== 'ConditionalExpression') return [staticValue(node)?.value];
      const condition = staticValue(node.test);
      if (condition) return possibleValues(condition.value ? node.consequent : node.alternate);
      return [...possibleValues(node.consequent), ...possibleValues(node.alternate)];
    };
    return {
      'JSXAttribute[name.name="hidden"]'(node) {
        const expression = node.value?.expression;
        if (expression && staticValue(expression)?.value === false) return;
        report(node);
      },
      'JSXAttribute:matches([name.name="sx"], [name.name="style"]) Property'(node) {
        const property = getPropertyName(node, context.sourceCode.getScope(node));
        const values = possibleValues(node.value);
        if (values.some((value) => hidesProperty(property, value, isFilePicker(context, node)))) report(node);
      },
      'JSXAttribute:matches([name.name="sx"], [name.name="style"]) > JSXExpressionContainer > Identifier'(node) {
        if (containsHiddenStyle(staticValue(node)?.value, isFilePicker(context, node))) report(node);
      },
      'JSXAttribute:matches([name.name="sx"], [name.name="style"]) SpreadElement'(node) {
        if (node.argument.type !== 'ObjectExpression' &&
            containsHiddenStyle(staticValue(node.argument)?.value, isFilePicker(context, node))) report(node);
      },
      JSXSpreadAttribute(node) {
        for (const props of possibleValues(node.argument)) {
          if (!props || typeof props !== 'object') continue;
          if ((Object.hasOwn(props, 'hidden') && props.hidden !== false && props.hidden != null) ||
              [props.sx, props.style].some((style) => containsHiddenStyle(style, isFilePicker(context, node)))) {
            report(node);
            return;
          }
        }
      },
    };
  },
};
