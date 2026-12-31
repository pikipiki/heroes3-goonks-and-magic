const READING_PERIOD = 500
const QUIET_PERIOD = 1200
const MILLISECONDS_PER_SECOND = 1000
export function startCount(moment) {
  const quietUntil = moment + QUIET_PERIOD
  return { pictures: 0, since: moment, quietUntil }
}
export function countPicture(count, moment) {
  const pictures = count.pictures + 1
  const elapsed = moment - count.since
  if (elapsed < READING_PERIOD) {
    return { count: { ...count, pictures }, rate: undefined }
  }
  const isQuiet = moment < count.quietUntil
  const measured = (pictures * MILLISECONDS_PER_SECOND) / elapsed
  const rate = isQuiet ? undefined : measured
  const restarted = { ...count, pictures: 0, since: moment }
  return { count: restarted, rate }
}
