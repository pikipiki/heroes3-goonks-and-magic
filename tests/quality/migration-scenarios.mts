const BATTLE = 'tests/quality/battle-presentation.test.mts'
const RECRUITMENT = 'tests/quality/recruitment-summary.test.mts'
const SCENARIOS = new Map([
  [
    BATTLE,
    {
      digest:
        '071f6f4eeaa2ea4f253c71ddd1f161818dd019bfd8171bca90d166385fdd0bd3',
      sections: [
        { first: 99, last: 119, name: 'checkSceneGeometry' },
        { first: 25, last: 38, name: 'checkContextualActions' },
      ],
    },
  ],
  [
    RECRUITMENT,
    {
      digest:
        '81c1f9da477d9fd14be931c6169d5f53fd978b0a15efd547f550b10aa0fda220',
      sections: [
        { first: 136, last: 154, name: 'checkFreeRecruitment' },
        { first: 61, last: 98, name: 'checkUnavailableRecruitment' },
      ],
    },
  ],
])

export function scenarioLayout(
  source: string,
  target: string,
  digest: string,
): string {
  const scenarios = SCENARIOS.get(target)
  if (!scenarios || scenarios.digest !== digest) {
    return source
  }

  const lines = source.split('\n')
  for (const { first, last, name } of scenarios.sections) {
    const call = name + '()'
    const body = lines.splice(first - 1, last - first + 1, call + ';')
    lines.push('function ' + call + ' {', ...body, '}')
  }

  return lines.join('\n')
}
