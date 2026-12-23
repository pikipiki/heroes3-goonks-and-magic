import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import filesystem from 'node:fs'
import path from 'node:path'
import {
  chooseAction,
  openNativeJourney,
  separateRouteAndMove,
  startScenario,
  tapBesideHero,
} from './native-journey.mjs'

const browserName = process.env.BROWSER || 'chromium'
const out = process.env.REVIEW_OUTPUT || '/tmp/goonk-town-machine-residency'
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8805'
const scenario = '000 - Resident town validation'
const fixture = execFileSync('python3', [
  '-c',
  `import zipfile,json,io,importlib.util
z=zipfile.ZipFile('maps/000-Goonk.vmap');e={n:z.read(n)for n in z.namelist()};o=[x for x in json.loads(e['objects.json'])if x['instanceName']in['goonkTown','goonkHero','enemyTown']]
for x in o:
 if x['instanceName']=='goonkHero':x['y']=9
 if x['instanceName']=='goonkTown':x['options']['buildings']['allOf'].append('goonk:blacksmith')
e['objects.json']=json.dumps(o).encode();h=json.loads(e['header.json']);h['name']='000 - Resident town validation';e['header.json']=json.dumps(h).encode()
for n in['english.json','french.json']:
 t=json.loads(e[n]);t['mapName']=h['name'];e[n]=json.dumps(t).encode()
spec=importlib.util.spec_from_file_location('n','scripts/normalize-map-instances.py');n=importlib.util.module_from_spec(spec);spec.loader.exec_module(n);e=n.normalize(e);b=io.BytesIO()
with zipfile.ZipFile(b,'w',zipfile.ZIP_DEFLATED)as z:
 for name,data in e.items():z.writestr(name,data)
import sys;sys.stdout.buffer.write(b.getvalue())`,
])

async function leaveTown(journey, inside) {
  const { engine } = journey
  await tapBesideHero(journey, { right: 0, down: 3 })
  await engine.until(({ hasPath }) => hasPath, 'The engine plans the path')
  await chooseAction(journey, 'Marcher')
  return engine.until(
    ({ mode, turn, heroMoving, hasPath, movement }) =>
      mode === 'map' &&
      turn &&
      !heroMoving &&
      !hasPath &&
      movement < inside.movement,
    'The hero walks out of the town',
  )
}

filesystem.mkdirSync(out, { recursive: true })
const journey = await openNativeJourney({
  origin,
  browserName,
  language: 'fr',
  viewport: { width: 844, height: 390 },
  scenario: fixture,
})
try {
  await startScenario(journey, scenario)
  await separateRouteAndMove(journey)
  const inside = journey.engine.current()
  assert.equal(
    inside.townWarMachine?.key,
    'core:ballista',
    'A visiting hero keeps the owned blacksmith machine shortcut',
  )
  await journey.page.screenshot({ path: path.join(out, 'resident.png') })
  const outside = await leaveTown(journey, inside)
  assert.equal(
    outside.townWarMachine,
    undefined,
    'Outside town exports no resident machine',
  )
  await journey.page.screenshot({ path: path.join(out, 'outside.png') })
  assert.deepEqual(journey.errors, [])
  const build = await fetch(`${origin}/engine-build.json`)
  const { sha256: engineSHA256 } = await build.json()
  filesystem.writeFileSync(
    path.join(out, 'result.json'),
    JSON.stringify(
      {
        passed: true,
        engineSHA256,
        insideMachine: inside.townWarMachine.key,
        insideMovement: inside.movement,
        outsideMovement: outside.movement,
        outsideMachineAbsent: true,
      },
      null,
      2,
    ),
  )
  console.log('PASS owned resident machine and real movement outside town')
} catch (error) {
  await journey.page.screenshot({ path: path.join(out, 'failure.png') })
  throw error
} finally {
  await journey.close()
}
