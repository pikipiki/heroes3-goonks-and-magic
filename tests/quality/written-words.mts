import type { TSESLint, TSESTree } from '@typescript-eslint/utils'
import type {
  Caller,
  FontEntry,
  TextAncestor,
  TextMatcher,
} from './written-words.types.mts'
const hasWords: TextMatcher = /\p{L}{2}/u
const capitalWord = /^\p{Lu}\p{Ll}{2,}(?:[\s'’,.:;!?…]|$)/u
const accentedText = /[à-ÿœ’…]/iu
const markupText = />[^<>]*\p{L}{3}[^<>]*</u
const keyNames =
  /^(?:Enter|Escape|Tab|Home|End|Page(?:Up|Down)|Backspace|Delete|Arrow(?:Up|Down|Left|Right))$/u
const shownAttributes: TextMatcher =
  /^(?:aria-label|title|placeholder|alt|label)$/u
const developerCalls = /^(?:.*Error|console|URL|RegExp)$/u

const isShownText = (text: string): boolean =>
  !keyNames.test(text) &&
  (capitalWord.test(text) || accentedText.test(text) || markupText.test(text))

const cssFamily = /^[-\w\s,"']+,(?:serif|sans-serif)$/u

const isCssFont = (node: FontEntry): boolean =>
  node.parent.type === 'Property' &&
  node.parent.key.name === 'fontFamily' &&
  typeof node.value === 'string' &&
  cssFamily.test(node.value)

const isMuiComponentMarker = (node: TextAncestor): boolean =>
  node.type === 'AssignmentExpression' &&
  node.left.type === 'MemberExpression' &&
  node.left.property.value === 'data-mui-component'

const calledName = ({ callee }: Caller): string =>
  callee?.object?.name ?? callee?.name ?? ''

const isTechnical = ({
  type,
  parent,
  ...node
}: Caller & {
  readonly type: string
  readonly parent?: TSESTree.Node
}): boolean =>
  /^(?:Import|Export|TS)/u.test(type) ||
  ((type === 'NewExpression' || type === 'CallExpression') &&
    developerCalls.test(calledName(node)))

const isNonDisplayContext = (node: TSESTree.Node): boolean =>
  isTechnical(node) || isMuiComponentMarker(node)

export const writtenWords: TSESLint.RuleModule<'words'> = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { words: 'Move this text to src/i18n' },
  },
  create(context) {
    const report = (node: TSESTree.Node): void =>
      context.report({ node, messageId: 'words' })

    const check = (node: TSESTree.Node, text: unknown): void => {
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
