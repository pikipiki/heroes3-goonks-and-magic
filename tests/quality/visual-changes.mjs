const declaredSuites = (process.env.GOONK_VISUAL_CHANGES ?? '')
  .split(/[\s,]+/)
  .filter(Boolean)

export function isDeclaredVisualChange(suite) {
  return declaredSuites.includes('all') || declaredSuites.includes(suite)
}

export function visualExitCode(suite, differenceCount) {
  if (!differenceCount) return 0
  if (!isDeclaredVisualChange(suite)) return 1
  console.warn(
    `Visual change declared for ${suite}: ${differenceCount} differences kept as a report.`,
  )
  return 0
}
