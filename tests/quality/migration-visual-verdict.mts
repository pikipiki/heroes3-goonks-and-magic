import { createHash } from 'node:crypto'

export const VISUAL_REPORT = 'tests/quality/visual/report.mts'
const PIXEL_TEST = 'tests/quality/visual-pixel-tolerance.test.mts'
const PIXEL_DIGEST =
  '9e16de9fa0395f690c037f0705155964812a46a49d8f24c3f2e0f571f527102b'
const ORIGINAL_DIGEST =
  '4c203dddb9a4a227bf3d2ecd1fedbd74ebe7a43e4db75bdd23f120ed090733ae'
const REQUIRED_IMPORT =
  "import { required } from '../../../src/browser/required-value.mts'\n"
const PENDING = "count('pending') + count('running')"
const ORIGINAL_CHOICE = [
  '? ' + PENDING,
  "        ? 'incomplet'",
  "        : 'échec'",
].join('\n')
const VERDICT_FUNCTION = [
  'function blockingVerdict(count) {',
  '  return ' + PENDING + " ? 'incomplet' : 'échec'",
  '}',
  '',
].join('\n')

export function lockedVisualLayout(target: string): boolean {
  return target === VISUAL_REPORT || target === PIXEL_TEST
}

function pixelLayout(source: string): string {
  const edge = source.replace(
    'column < 3 ? dark : column === 3 ? middle : light',
    '{ if (column < 3) { return dark } return column === 3 ? middle : light }',
  )

  return edge.replace(
    'column === 2 ? light : row < 2 ? middle : dark',
    '{ if (column === 2) { return light } return row < 2 ? middle : dark }',
  )
}

export function visualVerdictLayout(source: string, target: string): string {
  if (!lockedVisualLayout(target)) {
    return source
  }

  const digest = createHash('sha256').update(source).digest('hex')
  if (target === PIXEL_TEST) {
    return digest === PIXEL_DIGEST ? pixelLayout(source) : source
  }

  if (digest !== ORIGINAL_DIGEST) {
    return source
  }

  const guarded = source.replace(
    'lines[index].trim()',
    "required(lines[index], 'error line').trim()",
  )
  const choice = guarded.replace(ORIGINAL_CHOICE, '? blockingVerdict(count)')
  const declaration = 'export function analyzeRun'
  const report = choice.replace(declaration, VERDICT_FUNCTION + declaration)

  return REQUIRED_IMPORT + report
}
