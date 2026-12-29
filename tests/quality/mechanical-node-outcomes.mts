const TAP_HEADER = /^TAP version 13$/mu
const TAP_PASS =
  /^# tests ([1-9]\d*)\n# suites \d+\n# pass \1\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0$/mu
const TAP_DURATION =
  /^(?:[ \t]+duration_ms:|# duration_ms)[ \t]+\d+(?:\.\d+)?$/u

function tapOutcomes(report: string): string {
  const lines = report.split(/\r?\n/u)
  const untimed = lines.filter((line) => !TAP_DURATION.test(line))

  return untimed.join('\n')
}

export function sameNodeTestOutcomes(
  baseline: string,
  candidate: string,
): boolean {
  const original = tapOutcomes(baseline)
  const result = tapOutcomes(candidate)
  const matchingProtocol = TAP_HEADER.test(original) && TAP_HEADER.test(result)
  const passed = TAP_PASS.test(original)

  return matchingProtocol && passed && original === result
}
