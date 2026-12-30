export default {
  semi: false,
  singleQuote: true,
  trailingComma: 'all',
  printWidth: 80,
} satisfies { trailingComma: 'all' } & Record<string, unknown>
