interface ScriptConcealment {
  file: string
  scope: string
  declaration: string
  line: number
}

type StyleVariables = Map<string, Set<string>>

export function collectScriptVariables(
  source: string,
  file: string,
  variables: StyleVariables,
): StyleVariables

export function scriptConcealments(
  source: string,
  file: string,
  variables?: ReadonlyMap<string, ReadonlySet<string>>,
): ScriptConcealment[]
