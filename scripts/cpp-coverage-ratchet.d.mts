export function runCoverageCheck(
  paths: readonly string[],
  read: (path: string, encoding: 'utf8') => string,
  log: Pick<Console, 'log' | 'error'>,
): boolean
