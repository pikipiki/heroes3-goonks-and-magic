import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { forEachBrowser, eventually } from './engine-bridge-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

import type { Browser } from 'playwright-core'
import type {
  GalleryReport,
  GalleryScene,
} from './material-real-gallery-e2e.types.mts'

const prototypes = path.resolve('docs/design-prototypes/material3')
const gallery = await readFile(`${prototypes}/prototypes.html`, 'utf8')
const formats = ['360x640', '320x568', '640x360', '568x280']
const measure = `<button>Measure the captures</button><script>
document.querySelector("body>button:last-of-type").onclick=async()=>{const root=document.querySelector("#heroes-real-gallery"),images=[...root.querySelectorAll("img")];await Promise.all(images.map(image=>image.decode()));reportCaptures({samples:root.realCaptureGallery.data.samples.length,images:images.map(({naturalWidth,naturalHeight,alt})=>({width:naturalWidth,height:naturalHeight,alt}))});};
</script>`

async function openGallery(browser: Browser): Promise<GalleryScene> {
  const page = await browser.newPage({ viewport: { width: 760, height: 1000 } })
  const errors: string[] = []
  const reports: GalleryReport[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await silenceTestAudio(page)
  await page.exposeFunction('reportCaptures', (report: GalleryReport) =>
    reports.push(report),
  )
  await page.route('https://cdn.jsdelivr.net/**/captures/*.jpg', (route) => {
    const name = path.basename(new URL(route.request().url()).pathname)
    return route.fulfill({
      path: `${prototypes}/captures/${name}`,
      contentType: 'image/jpeg',
    })
  })
  await page.setContent(
    `<!doctype html><meta charset=utf-8>${gallery}${measure}`,
  )
  return { page, errors, reports }
}

async function captures({
  page,
  reports,
}: GalleryScene): Promise<GalleryReport> {
  const seen = reports.length
  await page.getByRole('button', { name: 'Measure the captures' }).click()
  await eventually(
    () => reports.length,
    (count) => count === seen + 1,
    'The captures are decoded',
  )
  const decoded = reports.at(-1)

  if (decoded === undefined) {
    throw new Error('Missing capture report')
  }

  return decoded
}

await forEachBrowser(async ({ name, browser }) => {
  const scene = await openGallery(browser)
  const { page } = scene
  const screen = page.getByLabel('Écran du jeu')
  const format = page.getByLabel('Format de l’écran')
  const screens = await screen.getByRole('option').allTextContents()
  assert(screens.length > 0, 'The gallery lists its screens')
  let shown = 0
  for (const label of screens)
    for (const size of formats) {
      await screen.selectOption({ label })
      await format.selectOption(size)
      const { samples, images } = await captures(scene)
      assert.equal(samples, 96)
      shown += images.length
      const [width, height] = size.split('x').map(Number)
      for (const image of images) {
        assert.equal(image.width, width)
        assert.equal(image.height, height)
        assert(image.alt.includes('capture native'))
      }
    }
  assert.equal(shown, 96, 'Every capture is shown once')
  assert.deepEqual(scene.errors, [])
  console.log(
    'PASS',
    name,
    '96 genuine native images, screen/format selection and exact dimensions',
  )
})
