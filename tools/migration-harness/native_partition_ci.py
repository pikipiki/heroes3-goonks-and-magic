"""Same-workflow native measurement, with exact committed source binding."""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from native_partition_reconcile import map_metrics, reconcile_empty, reconcile_missing_config, require, sha

LOTS = {
    'vitest-config': ('tests/quality/vitest.config.mjs', 'generic-vitest-config-native.test.mjs', ('tests/quality/covered-modules.mjs',)),
    'storybook': ('tests/quality/vitest.storybook.config.mjs', 'storybook-config-native.mjs', ('tests/quality/.storybook/main.mjs',)),
    'config': ('prettier.config.mts', 'generic-config-coverage.test.mjs', ()),
    'rule-timeout': ('tests/quality/no-set-timeout.mjs', 'generic-coverage-rule.test.mjs', ('tests/quality/restrict-identifier.mjs',)),
    'rule-effect': ('tests/quality/no-use-effect.mjs', 'generic-coverage-rule.test.mjs', ('tests/quality/restrict-identifier.mjs',)),
}


def committed(root, revision, path):
    raw = subprocess.check_output(['git', 'show', f'{revision}:{path}'], cwd=root)
    require(raw == (root / path).read_bytes(), 'working source differs from committed source')
    return raw


def measure(root, dest, lot, revision, run):
    target, test, dependencies = LOTS[lot]
    dest.mkdir()
    hashes = {}
    direct = lot in ('storybook', 'vitest-config')
    for path in (target, *dependencies):
        data = committed(root, revision, path)
        if not direct:
            location = dest / path
            location.parent.mkdir(parents=True, exist_ok=True)
            location.write_bytes(data)
        hashes[path] = sha(data)
    if direct:
        testpath = ('tests/quality/native-fixtures/' if lot == 'storybook' else 'tools/migration-harness/native-coverage-fixtures/') + test
        committed(root, revision, testpath)
        execution_root = root
        entry = testpath
    else:
        testpath = 'tools/migration-harness/native-coverage-fixtures/' + test
        (dest / test).write_bytes(committed(root, revision, testpath))
        (dest / 'node_modules').symlink_to(root / 'tests/quality/node_modules', target_is_directory=True)
        execution_root = dest
        entry = test
    env = dict(os.environ, QUALITY_LOT=lot)
    coverage = dest / 'coverage'
    extension = [f'--extension={Path(target).suffix}'] if target.endswith('.mts') else []
    subprocess.run([str(root / 'tests/quality/node_modules/.bin/c8'), '--all', *extension, '--exclude=**/node_modules/**', f'--include={target}', '--reporter=json-summary', '--reporter=json', '--reports-dir='+str(coverage), 'node', '--test', entry], cwd=execution_root, env=env, check=True)
    for path, digest in hashes.items():
        require(sha(committed(root, revision, path)) == digest == sha((execution_root / path).read_bytes()), 'source or dependency drift')
    raw = (coverage / 'coverage-final.json').read_bytes()
    summary_raw = (coverage / 'coverage-summary.json').read_bytes()
    data, summary = json.loads(raw), json.loads(summary_raw)
    path = str(execution_root / target)
    require(set(data) == {path} and set(summary) == {path, 'total'}, 'unexpected native coverage scope')
    metrics = map_metrics(data[path])
    require(metrics == summary[path], 'native summary mismatch')
    proof = dict(revision=revision, run=run, path=target, source_sha256=hashes[target], source_hashes=hashes,
                 metrics=metrics, raw_sha256=sha(raw), summary_sha256=sha(summary_raw), gate_closed=False)
    (coverage / 'proof.json').write_text(json.dumps(proof, indent=2))
    print('NATIVE_PARTITION_PROOF', json.dumps(proof))


def merge(root, prior, artifacts, output, revision, run):
    require((prior / 'qualification-sha.txt').read_text().strip() == revision, 'global report revision mismatch')
    inputs, hashes = {}, {}
    config_input = None; config_hashes = None
    selected = subprocess.check_output(['node', '--input-type=module', '-e', "import { coveredModules } from './tests/quality/covered-modules.mjs'; console.log(JSON.stringify(coveredModules))"], cwd=root, text=True)
    require(json.loads(selected).count('tests/quality/vitest.config.mjs') == 1, 'config not selected exactly once')
    for lot,(path,_,dependencies) in LOTS.items():
        artifact = artifacts / ('native-' + lot)
        proof = json.loads((artifact / 'proof.json').read_text())
        expected = {p:sha(committed(root, revision, p)) for p in (path, *dependencies)}
        require(proof['source_hashes'] == expected, 'native dependency source mismatch')
        row = dict(proof=proof, raw=(artifact/'coverage-final.json').read_bytes(), summary=(artifact/'coverage-summary.json').read_bytes())
        if lot == 'vitest-config':
            config_input, config_hashes = row, expected
        else:
            hashes[path] = expected[path]
            inputs[path] = row
    result, proof = reconcile_empty((prior/'coverage-final.json').read_bytes(),revision,run,inputs,hashes)
    require(config_input is not None, 'missing native configuration partition')
    result, config_proof = reconcile_missing_config(json.dumps(result).encode(), revision, run, config_input, config_hashes, checkout_root=str(root))
    proof['config_partition'] = config_proof
    output.mkdir()
    (output/'coverage-final.json').write_text(json.dumps(result))
    (output/'native-partition-proof.json').write_text(json.dumps(proof,indent=2))
    shutil.copyfile(prior/'qualification-sha.txt',output/'qualification-sha.txt')
    print('NATIVE_PARTITION_RECONCILED',json.dumps(proof))

if __name__ == '__main__':
    mode, checkout, *args = sys.argv[1:]
    root = Path(checkout).resolve()
    revision, run = os.environ['GITHUB_SHA'], os.environ['GITHUB_RUN_ID']
    require(subprocess.check_output(['git','rev-parse','HEAD'],cwd=root).decode().strip()==revision,'unexpected checkout HEAD')
    if mode == 'measure': measure(root,Path(args[0]).resolve(),args[1],revision,run)
    elif mode == 'merge': merge(root,*(Path(p).resolve() for p in args),revision,run)
    else: raise ValueError('unknown mode')
