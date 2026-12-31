export function flattenStylesheet(css: string): readonly unknown[]
export function stylesheetImpact(
  before: string,
  after: string,
  dependents: ReadonlyMap<string, { tokens: ReadonlySet<string> }>,
): { impacted: Map<string, string[]>; changedRules: number } | null
