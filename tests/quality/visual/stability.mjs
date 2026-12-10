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
