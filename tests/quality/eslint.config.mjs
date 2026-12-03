import typescriptParser from '@typescript-eslint/parser';

export default [{
  files: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
  languageOptions: {ecmaVersion: 'latest', parserOptions: {ecmaFeatures: {jsx: true}}},
  linterOptions: {noInlineConfig: true},
  rules: {
    'max-lines': ['error', {max: 300, skipBlankLines: true, skipComments: true}],
    'max-lines-per-function': ['error', {max: 80, skipBlankLines: true, skipComments: true, IIFEs: true}],
    'id-length': ['error', {min: 3, properties: 'never'}],
    'no-restricted-syntax': ['error', {
      selector: 'ObjectPattern > Property[shorthand=true] > Identifier.value[name=/^.{1,2}$/u]',
      message: 'Rename the destructured binding to an explicit name of at least three characters.',
    }],
  },
}, {
  files: ['**/*.{ts,mts,cts,tsx}'],
  languageOptions: {parser: typescriptParser},
}];
