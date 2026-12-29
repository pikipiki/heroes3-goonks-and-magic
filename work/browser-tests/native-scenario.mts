import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const repository = fileURLToPath(new URL('../..', import.meta.url))
const rewriteMap = `
import io, json, sys, zipfile
name, changes, header = json.load(sys.stdin)
out = io.BytesIO()
with zipfile.ZipFile('maps/000-Goonk.vmap') as source, zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as target:
    for entry in source.namelist():
        data = source.read(entry)
        if entry == 'header.json':
            data = json.dumps({**json.loads(data), 'name': name, **header}).encode()
        if entry == 'objects.json':
            objects = [item for item in json.loads(data) if changes.get(item['instanceName'], {}) is not None]
            for item in objects:
                change = dict(changes.get(item['instanceName'], {}))
                item['options'].update(change.pop('options', {}))
                item.update(change)
            data = json.dumps(objects).encode()
        target.writestr(entry, data)
sys.stdout.buffer.write(out.getvalue())
`

export const troops = (army: Readonly<Record<string, number>>) =>
  Object.entries(army).map(([creature, amount]) => ({
    type: `core:${creature}`,
    amount,
  }))

export function buildScenario(
  name: string,
  changes: Readonly<Record<string, Readonly<Record<string, unknown>> | null>>,
  header: Readonly<Record<string, unknown>> = {},
): Buffer {
  return execFileSync('python3', ['-c', rewriteMap], {
    cwd: repository,
    input: JSON.stringify([name, changes, header]),
    maxBuffer: 1 << 26,
  })
}
