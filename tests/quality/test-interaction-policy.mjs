import testingLibrary from 'eslint-plugin-testing-library'
import playwright from 'eslint-plugin-playwright'
import { getStaticValue } from '@eslint-community/eslint-utils'
import { restrictIdentifier } from './restrict-identifier.mjs'

function blocking(rules) {
  return Object.fromEntries(
    Object.entries(rules).map(([name, setting]) => [
      name,
      Array.isArray(setting)
        ? [setting[0] === 'warn' ? 'error' : setting[0], ...setting.slice(1)]
        : setting === 'warn'
          ? 'error'
          : setting,
    ]),
  )
}

const noBrowserBypass = restrictIdentifier(
  [
    'evaluate',
    'evaluateHandle',
    '$eval',
    '$$eval',
    'dispatchEvent',
    'elementHandle',
    'elementHandles',
    'waitForSelector',
  ],
  'Use public user-facing interactions and assertions instead of browser-side code or low-level DOM handles.',
)
const noDomBypass = restrictIdentifier(
  [
    'querySelector',
    'querySelectorAll',
    'getElementById',
    'getElementsByClassName',
    'getElementsByTagName',
    'dispatchEvent',
  ],
  'Use accessible Testing Library queries and userEvent instead of direct DOM selection or synthetic events.',
)

const browserActions = new Set([
  'click',
  'dblclick',
  'tap',
  'fill',
  'press',
  'pressSequentially',
  'type',
  'check',
  'uncheck',
  'selectOption',
  'setInputFiles',
  'hover',
  'dragTo',
  'goto',
  'reload',
  'waitFor',
  'waitForFunction',
  'waitForResponse',
  'waitForURL',
])
const noUnawaitedBrowserAction = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      unawaited:
        'Await or return the browser action promise before continuing the test.',
    },
  },
  create(context) {
    return {
      ExpressionStatement(node) {
        const expression =
          node.expression.type === 'ChainExpression'
            ? node.expression.expression
            : node.expression
        if (
          expression.type !== 'CallExpression' ||
          expression.callee.type !== 'MemberExpression'
        )
          return
        const { callee } = expression
        const name = callee.computed
          ? getStaticValue(
              callee.property,
              context.sourceCode.getScope(callee.property),
            )?.value
          : callee.property.name
        if (browserActions.has(name))
          context.report({ node: expression, messageId: 'unawaited' })
      },
    }
  },
}

export const testInteractionRules = {
  'no-browser-test-bypass': noBrowserBypass,
  'no-dom-test-bypass': noDomBypass,
  'no-unawaited-browser-action': noUnawaitedBrowserAction,
}

const extensions = '{js,mjs,cjs,jsx,ts,mts,cts,tsx}'
export const interactionPolicy = [
  {
    files: [
      `tests/**/*.${extensions}`,
      `src/**/*.test.${extensions}`,
      `**/*.stories.${extensions}`,
    ],
    plugins: { 'testing-library': testingLibrary },
    rules: {
      ...blocking(testingLibrary.configs['flat/react'].rules),
      'testing-library/prefer-user-event': 'error',
      'testing-library/prefer-user-event-setup': 'error',
    },
  },
  {
    files: ['tests/quality/react-testing-setup.mts'],
    rules: { 'testing-library/no-manual-cleanup': 'off' },
  },
  {
    files: [`**/*.stories.${extensions}`],
    rules: { 'testing-library/prefer-screen-queries': 'off' },
  },
  {
    files: [
      `tests/**/*.dom.test.${extensions}`,
      `src/**/*.test.${extensions}`,
      `**/*.stories.${extensions}`,
    ],
    rules: { 'goonk/no-dom-test-bypass': 'error' },
  },
  {
    files: [
      `work/browser-tests/**/*.${extensions}`,
      `tests/**/*.e2e.${extensions}`,
      `tests/**/*.spec.${extensions}`,
      `tests/quality/compare-*.${extensions}`,
      `tests/quality/visual/**/*.${extensions}`,
    ],
    plugins: { playwright },
    rules: {
      ...blocking(playwright.configs['flat/recommended'].rules),
      'playwright/no-raw-locators': 'error',
      'playwright/no-wait-for-timeout': 'off',
      'goonk/no-browser-test-bypass': 'error',
      'goonk/no-unawaited-browser-action': 'error',
    },
  },
]
