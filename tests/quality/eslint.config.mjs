import {fileURLToPath} from 'node:url';
import typescriptPlugin from '@typescript-eslint/eslint-plugin';
import typescriptParser from '@typescript-eslint/parser';
import noHiddenNativeMarkup from './no-hidden-native-markup.mts';
import noHiddenNativeTemplate from './no-hidden-native-template.mts';
import noHiddenNativeUi from './no-hidden-native-ui.mts';
import noHiddenReactUi from './no-hidden-react-ui.mts';
import noFixedTestWait from './no-fixed-test-wait.mts';
import noSetTimeout from './no-set-timeout.mts';
import noUseEffect from './no-use-effect.mts';
import {requireImageAlt} from './require-image-alt.mts';
import {noClickOnlyStaticControl} from './no-click-only-static-control.mts';
import {iconButtonName} from './icon-button-name.mts';
import {typedFunctionLength} from './typed-function-length.mts';
import {interactionPolicy, testInteractionRules} from './test-interaction-policy.mjs';

const explicitBinding = {
  selector: 'ObjectPattern > Property[shorthand=true] > Identifier.value[name=/^.{1,2}$/u]',
  message: 'Rename the destructured binding to an explicit name of at least three characters.',
};

const orderNames = '/^(?:command|sendMenuCommand|_vcmiMobileCommand)$/u';
const namedOrders = ['callee.name', 'callee.property.name'].map((name) => ({
  selector: `CallExpression[${name}=${orderNames}][arguments.0.type="Literal"]`,
  message: 'Name the engine order: use engine/order-codes.mjs instead of a number.',
}));

const enginePictures =
  '/^goonk(?:Artifact(?:Atlas|Ids)|Battle(?:Atlas|AtlasIds|Planes|SpriteBounds|SpriteBoundsComplete)|CreaturePreview(?:Atlas|ImageData|Rects|Version)|HeroIconAtlas|Minimap(?:Atlas|Level|Version)|NativeWindowToken|Portrait(?:Atlas|Ids|Version)|Siege(?:Atlas|Pieces)|VisitedObjectAtlas)$/u';
const engineAccess = [
  'MemberExpression[property.name=/^_vcmi/u]',
  'CallExpression[callee.property.name=/^(?:add|remove)EventListener$/u][arguments.0.value="goonk-state"]',
  'NewExpression[callee.name="CustomEvent"][arguments.0.value="goonk-state"]',
  `MemberExpression[property.name=${enginePictures}]`,
  `ObjectPattern > Property[key.name=${enginePictures}]`,
].map((selector) => ({
  selector,
  message: 'Reach the engine through the modules of the engine folder.',
}));

const typeRestrictions = [
  {
    selector: 'TSAnyKeyword',
    message: 'Use a precise type, or validate unknown input before using it.',
  },
  {
    selector: ':matches(TSAsExpression, TSTypeAssertion, TSNonNullExpression)',
    message: 'Use a type annotation, satisfies, or runtime narrowing instead of a type assertion.',
  },
  {
    selector: 'TSModuleDeclaration > Literal.id[value=/\\*/u]',
    message: 'Declare each module precisely instead of a wildcard.',
  },
];

const typedSources = (family, files = `src/${family}/**/*.mts`) => ({
  files: [files],
  ignores: ['src/**/*.{test,stories}.{ts,tsx}'],
  languageOptions: {
    parserOptions: {project: `tsconfig.${family}.json`, tsconfigRootDir: fileURLToPath(new URL('../..', import.meta.url))},
  },
  plugins: {'@typescript-eslint': typescriptPlugin},
  rules: {
    '@typescript-eslint/ban-ts-comment': ['error', {'ts-expect-error': true, 'ts-ignore': true, 'ts-nocheck': true, 'ts-check': true}],
    '@typescript-eslint/no-floating-promises': 'error',
    '@typescript-eslint/no-misused-promises': 'error',
    '@typescript-eslint/no-unsafe-argument': 'error',
    '@typescript-eslint/no-unsafe-assignment': 'error',
    '@typescript-eslint/no-unsafe-call': 'error',
    '@typescript-eslint/no-unsafe-member-access': 'error',
    '@typescript-eslint/no-unsafe-return': 'error',
    '@typescript-eslint/switch-exhaustiveness-check': 'error',
  },
});

export default [{
  files: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
  languageOptions: {ecmaVersion: 'latest', parserOptions: {ecmaFeatures: {jsx: true}}},
  linterOptions: {noInlineConfig: true},
  plugins: {
    goonk: {rules: {
      'no-use-effect': noUseEffect,
      'no-hidden-native-markup': noHiddenNativeMarkup,
      'no-hidden-native-template': noHiddenNativeTemplate,
      'no-hidden-native-ui': noHiddenNativeUi,
      'no-hidden-react-ui': noHiddenReactUi,
      'no-set-timeout': noSetTimeout,
      'no-fixed-test-wait': noFixedTestWait,
      'require-image-alt': requireImageAlt,
      'no-click-only-static-control': noClickOnlyStaticControl,
      'icon-button-name': iconButtonName,
      ...testInteractionRules,
    }},
  },
  rules: {
    'goonk/no-use-effect': 'error',
    'max-lines': ['error', {max: 300, skipBlankLines: true, skipComments: true}],
    'max-lines-per-function': ['error', {max: 80, skipBlankLines: true, skipComments: true, IIFEs: true}],
    'id-length': ['error', {min: 3, properties: 'never'}],
    'no-restricted-syntax': ['error', explicitBinding],
  },
}, {
  files: ['{src,web,scripts,docs/design-prototypes}/**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
  rules: {'goonk/no-set-timeout': 'error'},
}, {
  files: ['tests/**/*.test.mts', 'work/browser-tests/**/*.mts'],
  processor: typedFunctionLength,
}, {
  files: ['{tests,work/browser-tests}/**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
  rules: {'goonk/no-fixed-test-wait': 'error'},
}, {
  files: ['{src,web}/**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
  rules: {'goonk/no-hidden-native-markup': 'error', 'goonk/no-hidden-native-template': 'error', 'goonk/no-hidden-native-ui': 'error'},
}, {
  files: ['web/**/*.mjs'],
  ignores: ['web/engine/**'],
  rules: {'no-restricted-syntax': ['error', explicitBinding, ...namedOrders, ...engineAccess]},
}, {
  files: ['src/**/*.{jsx,tsx}'],
  rules: {'goonk/no-hidden-react-ui': 'error', 'goonk/require-image-alt': 'error'},
}, {
  files: ['src/**/*.tsx'],
  rules: {'goonk/no-click-only-static-control': 'error', 'goonk/icon-button-name': 'error'},
}, {
  files: ['**/*.{ts,mts,cts,tsx}'],
  languageOptions: {parser: typescriptParser},
  rules: {
    'no-nested-ternary': 'error',
    'no-restricted-syntax': ['error', explicitBinding, ...typeRestrictions, ...namedOrders],
  },
}, {
  ...typedSources('worker'),
}, {
  files: ['src/browser/**/*.mts'],
  ignores: ['src/browser/engine/**'],
  rules: {'no-restricted-syntax': ['error', explicitBinding, ...typeRestrictions, ...namedOrders, ...engineAccess]},
}, {
  files: ['src/**/*.test.tsx'],
  rules: {
    'no-restricted-imports': ['error', {patterns: [{
      group: ['**/main', '**/main.tsx', 'react-dom', 'react-dom/*', 'storybook/test', '**/ui/runtime.mjs', '**/providers/material/runtime.mjs', '**/ui/mui-runtime.mjs'],
      message: 'Render the component itself with render() from @testing-library/react.',
    }]}],
    'no-restricted-syntax': ['error', explicitBinding, ...typeRestrictions, ...namedOrders, {
      selector: 'CallExpression[callee.object.name="document"][callee.property.name=/^createElement/u]',
      message: 'Write the element in JSX and give it to render().',
    }],
  },
}, {
  files: ['src/**/*.stories.tsx'],
  rules: {
    'no-restricted-syntax': ['error', explicitBinding, ...typeRestrictions, ...namedOrders, {
      selector: 'ObjectPattern > Property[key.name="args"] > Identifier.value',
      message: 'Name the properties that the story reads: ({ args: { onChoose } }).',
    }],
  },
}, typedSources('browser'), typedSources('scripts'), typedSources('quality', '{tests/quality,work/browser-tests}/**/*.mts'), typedSources('ui', 'src/{main,{components,containers,hooks,i18n,pages,providers}/**/*}.{ts,tsx}'), ...interactionPolicy];
