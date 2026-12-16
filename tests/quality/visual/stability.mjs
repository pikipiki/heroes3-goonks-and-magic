export async function classifyFailures(
  failures,
  { screenOf, recapture, compare },
) {
  if (!failures.length) return []
  const screens = new Set(failures.map(({ file }) => screenOf(file)))
  await recapture(screens)
  const classified = []
  for (const failure of failures) {
    const repeatPixels = await compare(failure.file)
    classified.push({ ...failure, unstable: repeatPixels > 0, repeatPixels })
  }
  return classified
}

export function describeFailure({
  file,
  changedPixels,
  unstable,
  repeatPixels,
}) {
  if (unstable)
    return `Capture instable sur ${file} : deux captures du même commit diffèrent de ${repeatPixels} pixels (écart avec la référence : ${changedPixels}).`
  return `${file}: ${changedPixels} differing pixels`
}

export async function recheckCachedReference(
  failures,
  { screenOf, recapture, compare },
) {
  const stable = failures.filter(({ unstable }) => !unstable)
  if (!stable.length) return new Map()
  try {
    await recapture(new Set(stable.map(({ file }) => screenOf(file))))
  } catch (error) {
    console.warn(
      `Fresh reference capture failed, the cached reference is kept: ${error.message}`,
    )
    return new Map()
  }
  return new Map(
    await Promise.all(
      stable.map(async ({ file }) => [file, await compare(file)]),
    ),
  )
}
