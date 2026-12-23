const downloadReference =
  'folder=$(mktemp -d) && gh run download "$1" --name replay-reference --dir "$folder" && cat "$folder/reference.json" && rm -r "$folder"'
const referenceLine = /Z Visual reference: ([a-f0-9]{40})\s*$/mu
const declarationLine = /Z Declared visual changes: (\S.*?)\s*$/mu

function loadEvidence(execute, number, jobs) {
  if (!jobs.some(({ name }) => /(?:^| )Replay /u.test(name))) return undefined
  try {
    return JSON.parse(
      execute('sh', [
        '-c',
        downloadReference,
        'reference',
        String(number),
      ]).toString(),
    )
  } catch {
    return undefined
  }
}

export function loadRuns(execute, explicit) {
  const api = (path) =>
    JSON.parse(
      execute('gh', ['api', `repos/{owner}/{repo}/actions/${path}`]).toString(),
    )
  const recent = ['pages.yml', 'g2-replay.yml'].flatMap(
    (workflow) =>
      api(`workflows/${workflow}/runs?status=completed&per_page=10`)
        .workflow_runs,
  )
  const chosen = explicit.map((number) => api(`runs/${number}`))
  const unique = new Map([...recent, ...chosen].map((run) => [run.id, run]))
  return [...unique.values()]
    .sort((left, right) => right.id - left.id)
    .map(({ id: number, head_sha: sha, conclusion }) => {
      const { jobs } = api(`runs/${number}/jobs?per_page=100`)
      const evidence = loadEvidence(execute, number, jobs)
      return { id: number, sha, conclusion, jobs, evidence }
    })
}

export function parseVisualRecord(log) {
  const reference = referenceLine.exec(log)?.[1]
  const declared = declarationLine.exec(log)?.[1]
  if (!reference || !declared) return undefined
  return {
    reference,
    declared: declared === 'none' ? [] : declared.split(/ +/u),
  }
}

export function readVisualRecord(execute) {
  const cache = new Map()
  return ({ jobs }, jobName) => {
    const { id: number } = jobs.find(
      ({ name }) => name.split(' / ').at(-1) === jobName,
    )
    if (!cache.has(number)) {
      let record
      try {
        record = parseVisualRecord(
          execute('gh', [
            'run',
            'view',
            '--job',
            String(number),
            '--log',
          ]).toString(),
        )
      } catch {
        record = undefined
      }
      cache.set(number, record)
    }
    return cache.get(number)
  }
}

export function sourceChecks(execute, revision, common) {
  const cache = new Map()
  const succeeds = (args) => {
    try {
      execute('git', args)
      return true
    } catch {
      return false
    }
  }
  const remember = (key, compute) => {
    if (!cache.has(key)) cache.set(key, compute())
    return cache.get(key)
  }
  const isAvailable = (sha) =>
    remember(
      sha,
      () =>
        succeeds(['cat-file', '-e', `${sha}^{commit}`]) ||
        succeeds(['fetch', '--no-tags', '--depth=1', 'origin', sha]),
    )
  const isSame = (before, after, extra) => {
    const paths = [...common, ...extra]
    return remember([before, after, ...paths].join('\0'), () =>
      succeeds(['diff', '--quiet', before, after, '--', ...paths]),
    )
  }
  return {
    isFresh: (sha, extra) => isAvailable(sha) && isSame(sha, revision, extra),
    compareContent(reference, sha, extra) {
      if (!isAvailable(reference) || !isAvailable(sha)) return 'unknown'
      return isSame(reference, sha, extra) ? 'identical' : 'different'
    },
  }
}
