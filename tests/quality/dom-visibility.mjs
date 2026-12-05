import {parse} from 'postcss';

const hiddenValues = {
  display: 'none',
  visibility: 'hidden',
  'content-visibility': 'hidden',
  contentVisibility: 'hidden',
};

export function isHiddenDeclaration(property, value) {
  return Object.hasOwn(hiddenValues, property) && hiddenValues[property] === value;
}

export function isHiddenStyleText(value) {
  if (typeof value !== 'string') return false;
  try {
    return parse(value).some(node => node.type === 'decl' &&
      isHiddenDeclaration(node.prop.toLowerCase(), node.value.trim().toLowerCase()));
  } catch (error) {
    if (error.name !== 'CssSyntaxError') throw error;
    return false;
  }
}

function parentScope(node) {
  const ancestry = [];
  for (let parent = node.parent; parent && parent.type !== 'root'; parent = parent.parent) {
    ancestry.unshift(parent.selector ?? `@${parent.name} ${parent.params}`);
  }
  return ancestry;
}

function hiddenDeclarations(css, filename) {
  const hidden = [];
  parse(css, {from: filename}).walkDecls((declaration) => {
    const property = declaration.prop.toLowerCase();
    const value = declaration.value.trim().toLowerCase();
    if (!isHiddenDeclaration(property, value)) return;
    const scope = parentScope(declaration);
    hidden.push({
      key: JSON.stringify([scope, property, value]),
      scope: scope.join(' › '),
      property: `${property}: ${value}`,
      line: declaration.source.start.line,
    });
  });
  return hidden;
}

export function additionalHiddenDeclarations(before, after, filename) {
  const previous = new Map();
  for (const {key} of hiddenDeclarations(before, filename)) {
    previous.set(key, (previous.get(key) ?? 0) + 1);
  }
  return hiddenDeclarations(after, filename).filter(({key}) => {
    const count = previous.get(key) ?? 0;
    if (count === 0) return true;
    previous.set(key, count - 1);
    return false;
  });
}
