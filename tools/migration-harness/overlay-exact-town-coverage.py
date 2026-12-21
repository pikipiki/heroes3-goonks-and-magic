import hashlib
import json
import os
import subprocess
from pathlib import Path

root = Path(os.environ['GITHUB_WORKSPACE'])
temporary = Path(os.environ['RUNNER_TEMP'])
target = str(root / os.environ['TARGET_PATH'])
aggregate = temporary / 'final-partition-coverage'
selected = temporary / 'target-coverage'

def read(path):
    return json.loads(path.read_bytes())

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

coverage_path = aggregate / 'coverage-final.json'
prior = read(coverage_path)
fresh = read(selected / 'coverage-final.json')
assert target in prior and set(fresh) == {target}
summary = read(selected / 'coverage-summary.json')
assert set(summary) == {'total', target}
metrics = {key:summary[target][key] for key in ('lines','statements','functions','branches')}
assert all(value['covered'] == value['total'] and value['covered'] > 0 for value in metrics.values())
combined = {**prior, target: fresh[target]}
assert len(prior) == len(combined) == 330
assert {path for path in prior if prior[path] != combined[path]} == {target}
coverage_path.write_text(json.dumps(combined, separators=(',',':')) + '\n')
report = """
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import libCoverage from 'istanbul-lib-coverage'
import libReport from 'istanbul-lib-report'
import reports from 'istanbul-reports'
import { coveredModules } from './covered-modules.mjs'

const dir = resolve(process.env.RUNNER_TEMP, 'final-partition-coverage')
const data = JSON.parse(readFileSync(resolve(dir, 'coverage-final.json'), 'utf8'))
assert.equal(coveredModules.length, 330)
assert.deepEqual(new Set(Object.keys(data)), new Set(coveredModules.map(path => resolve('..', '..', path))))
for (const entry of Object.values(data)) {
  const values = [...Object.values(entry.s), ...Object.values(entry.f), ...Object.values(entry.b).flat()]
  assert.ok(values.every(value => Number.isSafeInteger(value) && value >= 0))
}
const coverageMap = libCoverage.createCoverageMap(structuredClone(data))
const context = libReport.createContext({ dir, coverageMap })
for (const name of ['json', 'json-summary', 'lcovonly']) reports.create(name).execute(context)
assert.deepEqual(JSON.parse(readFileSync(resolve(dir, 'coverage-final.json'), 'utf8')), data)
"""
subprocess.run(['node','--input-type=module','-'],cwd=root/'tests/quality',input=report.encode(),check=True,timeout=60)
receipt = {
    'revision':os.environ['GITHUB_SHA'],
    'run':int(os.environ['GITHUB_RUN_ID']),
    'prior_revision':os.environ['PRIOR_REVISION'],
    'prior_run':50915429263,
    'target_revision':os.environ['TARGET_REVISION'],
    'target_run':50922405379,
    'source':os.environ['TARGET_PATH'],
    'source_sha256':digest(Path(target)),
    'selected_coverage_sha256':digest(selected/'coverage-final.json'),
    'coverage_final_sha256':digest(coverage_path),
    'coverage_summary_sha256':digest(aggregate/'coverage-summary.json'),
    'retained_maps':329,
    'metrics':metrics,
}
(aggregate/'qualification-sha.txt').write_text(os.environ['GITHUB_SHA']+'\n')
(aggregate/'common-town-portrait-proof.json').write_text(json.dumps(receipt,indent=2)+'\n')
