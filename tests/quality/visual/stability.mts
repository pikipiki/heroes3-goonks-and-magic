import type {
  Failure,
  ClassifiedFailure,
  CaptureChecks,
  CaptureOptions,
} from './stability.types.mts'

export function classifyFailures(
  failures: readonly [],
  checks: CaptureOptions,
): Promise<ClassifiedFailure[]>
export function classifyFailures(
  failures: readonly Failure[],
  checks: CaptureChecks,
): Promise<ClassifiedFailure[]>
export async function classifyFailures(
  failures: readonly Failure[],
  { screenOf, recapture, compare }: CaptureOptions,
): Promise<ClassifiedFailure[]> {
  if (!failures.length) return []

  if (screenOf === undefined) {
    throw new Error('Missing screen selector')
  }

  if (compare === undefined) {
    throw new Error('Missing capture comparator')
  }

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
}: ClassifiedFailure): string {
  if (unstable)
    return `Capture instable sur ${file} : deux captures du même commit diffèrent de ${repeatPixels} pixels (écart avec la référence : ${changedPixels}).`

  return `${file}: ${changedPixels} differing pixels`
}

export async function recheckCachedReference(
  failures: readonly Pick<ClassifiedFailure, 'file' | 'unstable'>[],
  { screenOf, recapture, compare }: CaptureChecks,
): Promise<Map<string, number>> {
  const stable = failures.filter(({ unstable }) => !unstable)
  if (!stable.length) return new Map<string, number>()

  try {
    await recapture(new Set(stable.map(({ file }) => screenOf(file))))
  } catch (error: unknown) {
    if (!(error instanceof Error)) {
      throw new Error('Expected reference capture error')
    }

    console.warn(
      `Fresh reference capture failed, the cached reference is kept: ${error.message}`,
    )

    return new Map<string, number>()
  }

  return new Map(
    await Promise.all(
      stable.map(async ({ file }): Promise<[string, number]> => [
        file,
        await compare(file),
      ]),
    ),
  )
}
