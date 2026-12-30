const NONTRANSFERABLE_STYLE = new Set([
  '@typescript-eslint/consistent-type-imports',
  '@typescript-eslint/explicit-function-return-type',
  '@typescript-eslint/naming-convention',
  'goonk/directQueries',
  'goonk/groupedTypeImports',
  'goonk/onlyTypes',
  'goonk/typesBesideComponent',
  'goonk/typesInOwnFile',
])

export function inheritedStyleBaseline(
  reference: Readonly<Record<string, number>>,
  path: string,
  diagnostics: readonly (string | null)[],
): Record<string, number> {
  const virtual = new Map<string, number>()

  for (const rule of diagnostics) {
    if (rule && !NONTRANSFERABLE_STYLE.has(rule)) {
      const ruleKey = path + ' ' + rule
      virtual.set(ruleKey, (virtual.get(ruleKey) ?? 0) + 1)
    }
  }

  const inherited = { ...reference }

  for (const [ruleKey, count] of virtual) {
    inherited[ruleKey] = Math.max(count, inherited[ruleKey] ?? 0)
  }

  return inherited
}
