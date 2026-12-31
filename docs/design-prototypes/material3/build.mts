import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
const dir = 'docs/design-prototypes/material3'
const data: typeof import('./real-captures.json') = JSON.parse(
  fs.readFileSync(dir + '/real-captures.json', 'utf8'),
)
const revision =
  process.env.REAL_UI_ASSET_REVISION ||
  execFileSync('git', ['log', '-1', '--format=%H', '--', dir + '/captures'], {
    encoding: 'utf8',
  }).trim()
if (!/^[a-f0-9]{40}$/.test(revision))
  throw Error(
    'Commit the verified native captures before building the gallery.',
  )
const base = `https://cdn.jsdelivr.net/gh/pikipiki/heroes3-goonks-and-magic@${revision}/${dir}/captures`
const embedded: Record<string, string> = {}
for (const sample of data.samples.filter(
  (s) => s.screen === 'blacksmith' && s.width === 640 && s.height === 360,
))
  embedded[sample.file] =
    'data:image/jpeg;base64,' +
    fs.readFileSync(path.join(dir, 'captures', sample.file)).toString('base64')
const publicData = {
  samples: data.samples.map(
    ({ screen, label, width, height, design, file }) => ({
      screen,
      label,
      width,
      height,
      design,
      file,
    }),
  ),
}
const html = fs
  .readFileSync(dir + '/gallery.template.html', 'utf8')
  .replace('__REAL_DATA__', JSON.stringify(publicData))
  .replace('__EMBEDDED__', JSON.stringify(embedded))
  .replace('__ASSET_BASE__', base)
if (Buffer.byteLength(html) >= 1000000) throw Error('Gallery exceeds 1 MB')
fs.writeFileSync(dir + '/prototypes.html', html)
if (process.env.PROTOTYPE_OUTPUT)
  fs.writeFileSync(process.env.PROTOTYPE_OUTPUT, html)
console.log(
  `${new Set(data.samples.map((s) => s.screen)).size} actual screens; ${data.samples.length} native captures; ${Buffer.byteLength(html)} bytes`,
)
