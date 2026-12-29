import { execFileSync } from 'node:child_process'

const generator = `
import io, json, sys, zipfile
result = io.BytesIO()
with zipfile.ZipFile('maps/000-Goonk.vmap') as source, zipfile.ZipFile(result, 'w', zipfile.ZIP_DEFLATED) as target:
    for name in source.namelist():
        data = source.read(name)
        if name == 'header.json':
            data = json.dumps({**json.loads(data), 'name': sys.argv[1]}).encode()
        if name in ('english.json', 'french.json'):
            data = json.dumps({**json.loads(data), 'mapName': sys.argv[1]}).encode()
        target.writestr(name, data)
sys.stdout.buffer.write(result.getvalue())
`

export const showcaseNamed = (name: string) =>
  execFileSync('python3', ['-c', generator, name])
