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

function splitTopLevel(text) {
  const parts = [''];
  let depth = 0;
  for (const [token] of text.matchAll(/"[^"]*"|'[^']*'|\\.|[^]/gu)) {
    if (token === '(' || token === '[') depth += 1;
    if (token === ')' || token === ']') depth -= 1;
    if (token === ',' && depth === 0) parts.push('');
    else parts[parts.length - 1] += token;
  }
  return parts.map(part => part.trim());
}

function selectorVariants(selector) {
  return splitTopLevel(selector).flatMap((part) => {
    const group = /:is\(((?:[^()\s>+~,]|\s*,\s*)*)\)/u.exec(part);
    if (!group) return [part];
    return splitTopLevel(group[1]).flatMap(choice => selectorVariants(
      part.slice(0, group.index) + choice + part.slice(group.index + group[0].length),
    ));
  });
}

function targetKeys(key) {
  const [scope, ...declaration] = JSON.parse(key);
  return selectorVariants(scope.at(-1) ?? '')
    .map(selector => JSON.stringify([scope.slice(0, -1), selector, ...declaration]));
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
  const previousTargets = new Set();
  for (const {key} of hiddenDeclarations(before, filename)) {
    previous.set(key, (previous.get(key) ?? 0) + 1);
    for (const target of targetKeys(key)) previousTargets.add(target);
  }
  return hiddenDeclarations(after, filename).filter(({key}) => {
    const count = previous.get(key);
    if (count === undefined) return !targetKeys(key).every(target => previousTargets.has(target));
    if (count === 0) return true;
    previous.set(key, count - 1);
    return false;
  });
}
