import hashlib
import io
import json
import os
import subprocess
import zipfile
from pathlib import Path, PurePosixPath

root = Path(os.environ['GITHUB_WORKSPACE'])
temporary = Path(os.environ['RUNNER_TEMP'])
aggregate = temporary / 'final-partition-coverage'
repository = os.environ['GITHUB_REPOSITORY']
policy_file = root / 'tools/migration-harness/battle-projection-common-coverage-inputs.json'
policy = json.loads(policy_file.read_bytes())
metrics = ('lines','statements','functions','branches')

def run(*args, **kwargs):
    return subprocess.check_output(args, timeout=100, **kwargs)

def api(path, *args):
    return run('gh','api',*args,f'repos/{repository}/{path}')

def hash_bytes(data):
    return hashlib.sha256(data).hexdigest()

def verified_zip(receipt):
    info=json.loads(api(f'actions/runs/{receipt["run"]}'))
    assert info['head_sha']==receipt['revision'] and info['id']==receipt['run']
    job=json.loads(api(f'actions/jobs/{receipt["job"]}'))
    assert job['run_id']==info['id'] and job['name']==receipt['job_name']
    assert next(item for item in job['steps'] if item['name']==receipt['step'])['conclusion']==receipt['step_status']
    assert job['conclusion']==receipt['job_status']
    log=api(f'actions/jobs/{job["id"]}/logs','--allow-escape-sequences').decode()
    assert f'Artifact ID {receipt["artifact"]}' in log
    assert f'SHA256 digest of uploaded artifact zip is {receipt["sha256"]}' in log
    artifact=json.loads(api(f'actions/artifacts/{receipt["artifact"]}'))
    assert artifact['workflow_run']['id']==info['id'] and artifact['workflow_run']['head_sha']==info['head_sha']
    assert not artifact['expired'] and artifact['digest']=='sha256:'+receipt['sha256']
    assert artifact['size_in_bytes']<20*1024*1024
    zipped=api(f'actions/artifacts/{receipt["artifact"]}/zip')
    assert hash_bytes(zipped)==receipt['sha256']
    archive=zipfile.ZipFile(io.BytesIO(zipped))
    names=archive.namelist()
    assert len(set(names))==len(names)
    for name in names:
        path=PurePosixPath(name)
        assert not path.is_absolute() and '..' not in path.parts and '\\' not in name
        assert archive.getinfo(name).file_size<25*1024*1024
    return archive

def select(archive, filenames):
    [name]=[path for path in archive.namelist() if path in filenames]
    return archive.read(name)

def diff_paths(left, right):
    return set(run('git','diff','--name-only','-z',left,right,cwd=root).decode().split('\0'))-{''}

def coverage_key(data, relative):
    [key]=[key for key in data if key.endswith('/'+relative)]
    return key

initial=policy['initial']
with verified_zip(initial) as previous:
    assert previous.read('qualification-sha.txt').decode().strip()==initial['revision']
    original=previous.read('coverage-final.json')
    assert hash_bytes(original)==initial['report_sha256']
    prior=json.loads(original)

installed=run('node','--input-type=module','-e',
    "import { coveredModules } from './tests/quality/covered-modules.mjs'; console.log(JSON.stringify(coveredModules))",
    cwd=root)
registry=json.loads(installed)
expected=set(policy['sources'])
assert len(registry)==len(set(registry))==len(prior)==330
assert set(prior)=={str(root / name) for name in registry}
assert diff_paths(initial['revision'],'HEAD')==set(policy['allowed_changes'])
assert diff_paths(initial['revision'],'HEAD')&set(registry)==expected
critical=['src','web','scripts','work/vcmi-wasm','package.json','pnpm-lock.yaml','pnpm-workspace.yaml',
          'tests/fixtures/era-gameplay/wog-source-transitions.json',
          'tests/fixtures/era-gameplay/rogue-ambush-frontend-revalidation.json','tests/quality/eslint-suppressions.json','tests/quality/battle-dual-view-fixtures.mjs','tests/quality/battle-dual-view-layout.dom.test.mjs','tests/quality/battle-dual-view-pointer.dom.test.mjs',
          'tests/quality/pnpm-lock.yaml','tests/quality/pnpm-workspace.yaml','work/browser-tests/pnpm-lock.yaml',
          'work/browser-tests/pnpm-workspace.yaml','docs/typescript-migration/inventory-current.json']
critical_changes=set(run('git','diff','--name-only','-z',initial['revision'],'HEAD','--',*critical,cwd=root).decode().split('\0'))-{''}
assert critical_changes == set(policy['allowed_critical_changes'])
assert critical_changes & set(registry) == expected
aggregate.mkdir()
replaced={}

for relative, receipt in policy['sources'].items():
    assert not (diff_paths(receipt['revision'],'HEAD')&{relative})
    with verified_zip(receipt) as archive:
        detailed=select(archive,receipt['coverage_names'])
        summary=select(archive,receipt['summary_names'])
    detail=json.loads(detailed)
    summary_report=json.loads(summary)
    key=coverage_key(detail,relative)
    assert key==coverage_key(summary_report,relative)==str(root/relative)
    values={metric:summary_report[key][metric] for metric in metrics}
    assert all(value['total']>0 and value['covered']==value['total'] and value['pct']==100 for value in values.values())
    replaced[relative]={
        'sha256':hash_bytes((root/relative).read_bytes()),
        'coverage_sha256':hash_bytes(detailed),
        'summary_sha256':hash_bytes(summary),
        'metrics':values,
        'run':receipt['run'],
        'artifact':receipt['artifact'],
    }
    prior[key]=detail[key]

assert set(replaced)==expected
output=aggregate/'coverage-final.json'
output.write_text(json.dumps(prior,separators=(',',':'))+'\n')
renderer="""
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import libCoverage from 'istanbul-lib-coverage'
import libReport from 'istanbul-lib-report'
import reports from 'istanbul-reports'

const dir = resolve(process.env.RUNNER_TEMP, 'final-partition-coverage')
const data = JSON.parse(readFileSync(resolve(dir, 'coverage-final.json'), 'utf8'))
assert.equal(Object.keys(data).length, 330)
const coverageMap = libCoverage.createCoverageMap(structuredClone(data))
const context = libReport.createContext({ dir, coverageMap })
for (const name of ['json', 'json-summary', 'lcovonly']) reports.create(name).execute(context)
assert.deepEqual(JSON.parse(readFileSync(resolve(dir, 'coverage-final.json'), 'utf8')), data)
"""
run('node','--input-type=module','-',cwd=root/'tests/quality',input=renderer.encode())
(aggregate/'qualification-sha.txt').write_text(os.environ['GITHUB_SHA']+'\n')
proof={
    'revision':os.environ['GITHUB_SHA'],
    'run':int(os.environ['GITHUB_RUN_ID']),
    'previous_run':initial['run'],
    'retained_maps':330-len(replaced),
    'updated_maps':replaced,
    'coverage_final_sha256':hash_bytes(output.read_bytes()),
    'coverage_summary_sha256':hash_bytes((aggregate/'coverage-summary.json').read_bytes()),
}
(aggregate/'common-battle-projection-coverage-proof.json').write_text(json.dumps(proof,indent=2)+'\n')
