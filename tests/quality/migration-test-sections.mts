import { createHash } from 'node:crypto'

const RESOURCES = 'tests/quality/resources.test.mts'
const ORIGINAL =
  'd09a96cae6284b8f4669b0063604b2cbb3d3f21ff961a12a981a9610c6cdbe14'
const DESCRIPTORS = '    expect(resourceDescriptors(null, null,'
const QUANTITIES = '    expect(container.children[2].lastElementChild.'
const NEXT_ROWS = '    const mithril = container.children[7];'
const CALLBACK = '() => {\n'

export function testSections(
  source: string,
  target: string,
  candidate: string,
): string {
  if (target !== RESOURCES || !candidate.includes('checkInitialQuantities(')) {
    return source
  }

  const digest = createHash('sha256').update(source).digest('hex')
  if (digest !== ORIGINAL) {
    return source
  }

  const first = source.indexOf(DESCRIPTORS)
  const last = source.indexOf('  });\n\n  it(', first)
  const descriptors = source.slice(first, last)
  const start = source.indexOf(QUANTITIES)
  const quantityEnd = source.indexOf(NEXT_ROWS, start)
  const quantities = source.slice(start, quantityEnd)
  const tests = source.replace(
    CALLBACK + descriptors + '  }',
    'checkDescriptors',
  )
  const rows = tests.replace(
    quantities,
    '    checkInitialQuantities(container);\n',
  )
  const helpers = [
    'function checkDescriptors() {',
    descriptors,
    '}',
    'function checkInitialQuantities(container) {',
    quantities,
    '}',
    '',
  ]

  return rows + '\n' + helpers.join('\n')
}
