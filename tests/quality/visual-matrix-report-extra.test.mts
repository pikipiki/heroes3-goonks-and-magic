import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { expect, test, vi } from 'vitest'
import { reportMatrixComparison } from './visual/matrix-report.mts'

const filename = 'matrix-after-chromium-sample-en-430.png'
const unexpected = 'matrix-after-webkit-other-en-430.png'

function screenshot() {
  const image = new PNG({ width: 20, height: 20 })

  image.data.fill(255)

  return PNG.sync.write(image)
}

async function withOutput(
  run: (output: string) => Promise<void> | void,
): Promise<void> {
  const output = await mkdtemp(join(tmpdir(), 'quality-matrix-extra-'))

  try {
    await mkdir(join(output, 'actual'))
    await mkdir(join(output, 'expected'))
    await run(output)
  } finally {
    await rm(output, { recursive: true, force: true })
  }
}

test('rejects missing and unexpected matrix screenshots before comparison', async () => {
  await withOutput(async (output: string) => {
    const recaptureCandidate = vi.fn()
    const recaptureReference = vi.fn()
    const image = screenshot()

    await writeFile(join(output, 'expected', filename), image)
    await writeFile(join(output, 'actual', unexpected), image)

    await expect(
      reportMatrixComparison({
        output,
        suite: 'sample',
        images: [filename],
        recaptureCandidate,
        recaptureReference,
      }),
    ).rejects.toThrow(
      `Unexpected matrix screenshots in ${join(output, 'actual')}: ${JSON.stringify({ missing: [filename], unexpected: [unexpected] })}`,
    )
    expect(recaptureCandidate).not.toHaveBeenCalled()
    expect(recaptureReference).not.toHaveBeenCalled()
  })
})

test('records matching screenshots without differences or fresh captures', async () => {
  await withOutput(async (output: string) => {
    const recaptureCandidate = vi.fn()
    const recaptureReference = vi.fn()
    const image = screenshot()

    await writeFile(join(output, 'expected', filename), image)
    await writeFile(join(output, 'actual', filename), image)
    await writeFile(join(output, 'actual', 'metadata.json'), '{}')

    expect(
      await reportMatrixComparison({
        output,
        suite: 'sample',
        images: [filename],
        recaptureCandidate,
        recaptureReference,
      }),
    ).toBe(0)
    expect(recaptureCandidate).not.toHaveBeenCalled()
    expect(recaptureReference).not.toHaveBeenCalled()
    expect(await readdir(join(output, 'differences'))).toEqual([])
    expect(
      JSON.parse(await readFile(join(output, 'comparison.json'), 'utf8')),
    ).toEqual({ results: [{ file: filename, changedPixels: 0 }], failures: [] })
  })
})
