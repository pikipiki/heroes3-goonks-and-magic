const hasWords = /\p{L}{2}/u
const capitalWord = /^\p{Lu}\p{Ll}{2,}(?:[\s'’,.:;!?…]|$)/u
const accentedText = /[à-ÿœ’…]/iu
const markupText = />[^<>]*\p{L}{3}[^<>]*</u
const keyNames =
  /^(?:Enter|Escape|Tab|Home|End|Page(?:Up|Down)|Backspace|Delete|Arrow(?:Up|Down|Left|Right))$/u
const shownAttributes = /^(?:aria-label|title|placeholder|alt|label)$/u
const developerCalls = /^(?:.*Error|console|URL|RegExp)$/u

const isShownText = (text) =>
  !keyNames.test(text) &&
  (capitalWord.test(text) || accentedText.test(text) || markupText.test(text))

const cssFamily = /^[-\w\s,"']+,(?:serif|sans-serif)$/u
const isCssFont = (node) =>
  node.parent.type === 'Property' &&
  node.parent.key.name === 'fontFamily' &&
  typeof node.value === 'string' &&
  cssFamily.test(node.value)

const isMuiComponentMarker = (node) =>
  node.type === 'AssignmentExpression' &&
  node.left.type === 'MemberExpression' &&
  node.left.property.value === 'data-mui-component'

const calledName = ({ callee }) => callee?.object?.name ?? callee?.name ?? ''

const isTechnical = ({ type, parent, ...node }) =>
  /^(?:Import|Export|TS)/u.test(type) ||
  ((type === 'NewExpression' || type === 'CallExpression') &&
    developerCalls.test(calledName(node)))

const isNonDisplayContext = (node) =>
  isTechnical(node) || isMuiComponentMarker(node)

export const writtenWords = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { words: 'Move this text to src/i18n' },
  },
  create(context) {
    const report = (node) => context.report({ node, messageId: 'words' })
    const check = (node, text) => {
      if (typeof text !== 'string' || !isShownText(text)) return
      if (!context.sourceCode.getAncestors(node).some(isNonDisplayContext))
        report(node)
    }
    return {
      Literal(node) {
        const { parent, value } = node
        if (parent.type === 'Property' && parent.key === node) return
        if (isCssFont(node)) return
        if (parent.type !== 'JSXAttribute') check(node, value)
        else if (shownAttributes.test(parent.name.name) && hasWords.test(value))
          report(node)
      },
      TemplateElement: (node) => check(node, node.value.cooked),
      JSXText(node) {
        if (hasWords.test(node.value)) report(node)
      },
    }
  },
}
