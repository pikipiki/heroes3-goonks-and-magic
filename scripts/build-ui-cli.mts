import { lstatSync, readlinkSync, symlinkSync } from 'node:fs'
import { basename } from 'node:path'

const TYPED_WITNESSES = [
  'measure-mobile-upgrade',
  'qualify-hosting-mobile',
  'qualify-commander-states',
  'initial-download-fixture',
  'henchman-banner-transfer',
  'qualify-city-scenes',
  'qualify-cave-demolition',
  'qualify-town-transfer',
  'qualify-battle-single-loss',
  'qualify-guild-population',
  'qualify-henchman-banner',
  'online-room-rail-e2e',
  'qualify-campaign-bonus',
  'qualify-tavern-candidate',
  'material-select-state-compare',
  'hosted-code-copy-compare',
  'native-resource-amounts-compare',
  'resource-rows-compare',
  'weekly-roster-state-compare',
  'storage-state-compare',
  'artifact-transfer-compare',
  'hosted-castles-proof-compare',
  'hosted-alert-ack-compare',
  'static-server',
  'silent-audio',
  'stable-capture',
  'qualify-sprite-outline',
  'qualify-storage-navigation',
  'spell-cancel-compare',
  'town-portrait-compare',
]

function prepareWitness(name: string): void {
  const source = `work/browser-tests/${name}.mts`
  const entry = `work/browser-tests/${name}.mjs`
  const target = basename(source)
  if (!lstatSync(source).isFile()) {
    throw new Error(`Missing witness source at ${source}`)
  }

  const existing = lstatSync(entry, { throwIfNoEntry: false })

  if (existing) {
    if (!existing.isSymbolicLink() || readlinkSync(entry) !== target) {
      throw new Error(`Unexpected file at ${entry}`)
    }

    return
  }

  symlinkSync(target, entry, 'file')
}

process.argv[1] = 'scripts/build-ui.mjs'
await import('./build-ui.mts')

if (lstatSync('work/browser-tests', { throwIfNoEntry: false })?.isDirectory()) {
  for (const name of TYPED_WITNESSES) {
    prepareWitness(name)
  }
}
