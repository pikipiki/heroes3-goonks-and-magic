export type GitArguments = ['ls-files' | 'ls-tree' | 'show', ...string[]]
export interface Checkout {
  repository: string
  git: ((args: GitArguments) => string) | undefined
}
