export type ProgressCall = (
  target: 'name' | 'begin' | 'finish' | 'update',
  ...values: unknown[]
) => Promise<unknown>
