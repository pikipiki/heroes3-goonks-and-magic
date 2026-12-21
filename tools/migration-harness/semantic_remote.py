"""Remote entry point. Promotion is a new isolated ref, never a merge or deploy."""
import base64
import json
import os
from pathlib import Path
import subprocess
import sys
from semantic_gate import digest, manifest_files, prove, validate_promotion, SemanticRejected

ROOT = Path(__file__).resolve().parents[2]
PLAN = ROOT/'tools/migration-harness/semantic-plan.json'
REPO = 'pikipiki/heroes3-goonks-and-magic'
REF = 'quality/semantic-qualification-20261221'


def require_env():
    if (os.environ.get('GITHUB_REPOSITORY') != REPO or os.environ.get('GITHUB_REF') != 'refs/heads/'+REF
            or os.environ.get('GITHUB_RUN_ATTEMPT') != '1' or os.environ.get('DEEPSEEK_API_KEY')):
        raise SemanticRejected('unexpected qualification environment')
    manifest = json.loads(PLAN.read_text())
    if digest(ROOT/'tests/quality/wave3-fixture.mjs') != manifest['helper_sha256']:
        raise SemanticRejected('helper drift')
    manifest_files(ROOT, manifest)
    return manifest


def api(path, data=None, method=None):
    args = ['gh', 'api', 'repos/'+REPO+'/'+path]
    if method: args += ['-X', method]
    if data is not None: args += ['--input', '-']
    raw = subprocess.check_output(args, input=json.dumps(data).encode() if data is not None else None, timeout=30)
    return json.loads(raw)


def predecessor(manifest):
    run = api('actions/runs/'+str(manifest['predecessor_run']))
    if (run['head_sha'] != manifest['base'] or run['run_attempt'] != 1 or run['conclusion'] != 'success'
            or run['status'] != 'completed'):
        raise SemanticRejected('base qualification not green')
    jobs = api('actions/runs/'+str(manifest['predecessor_run'])+'/attempts/1/jobs?per_page=100')
    expected = {'control','harness','coverage_diagnostic','isolated_rule_coverage','final_partition_coverage'}
    if (jobs['total_count'] != len(expected) or {j['name'] for j in jobs['jobs']} != expected
            or any(j['conclusion'] != 'success' or j['head_sha'] != manifest['base'] for j in jobs['jobs'])):
        raise SemanticRejected('base job set not green')


def evidence(manifest, directory):
    report = json.loads((directory/'vitest.json').read_text())
    native = json.loads((directory/'coverage-summary.json').read_text())
    return prove(ROOT, manifest, report, native, os.environ['GITHUB_SHA'])


def promote(manifest, directory):
    predecessor(manifest)
    proof = evidence(manifest, directory)
    if json.loads((directory/'proof.json').read_text()) != proof:
        raise SemanticRejected('independent evidence mismatch')
    branch = manifest['promotion_branch']
    tests = validate_promotion(ROOT, manifest, proof, os.environ['GITHUB_SHA'], branch)
    base = manifest['base']
    # Verify existing base paths and immutable generic sources directly from GitHub.
    tree = api('git/commits/'+base)['tree']['sha']
    existing = api('git/trees/'+tree+'?recursive=1')
    if existing['truncated']:
        raise SemanticRejected('incomplete base tree')
    blobs = {x['path']: x['sha'] for x in existing['tree'] if x['type'] == 'blob'}
    if set(tests) & set(blobs):
        raise SemanticRejected('would overwrite existing test')
    for path in proof['sources'] | {'tests/quality/wave3-fixture.mjs': manifest['helper_sha256']}:
        raw = base64.b64decode(api('git/blobs/'+blobs[path])['content'])
        if raw != (ROOT/path).read_bytes():
            raise SemanticRejected('base source drift')
    ref = subprocess.run(['gh','api','repos/'+REPO+'/git/ref/heads/'+branch], capture_output=True, timeout=30)
    if ref.returncode == 0 or b'404' not in ref.stderr:
        raise SemanticRejected('promotion ref already exists or could not be verified')
    # Add only reviewed tests and the written migration relay; no candidate code or workflow changes.
    relay = 'docs/typescript-migration/lots/G1-semantic-qualified-2026-12-21.md'
    old = base64.b64decode(api('git/blobs/'+blobs['MIGRATION_TYPESCRIPT.md'])['content']).decode()
    record = (f'\n\nSemantic QA: {len(tests)} reviewed generic test files qualified against `{base}` '
              f'by workflow {os.environ["GITHUB_RUN_ID"]}. Native coverage remains diagnostic; '
              f'no production gates promoted. [Relay]({relay}).\n')
    relay_bytes = ('# Semantic QA isolated integration\n\n'+json.dumps(proof,indent=2)+'\n')
    files = {path:(ROOT/path).read_text() for path in tests}
    files.update({'MIGRATION_TYPESCRIPT.md':old+record,relay:relay_bytes})
    newtree = api('git/trees', {'base_tree':tree,'tree':[{'path':p,'mode':'100644','type':'blob','content':v} for p,v in files.items()]}, 'POST')['sha']
    commit = api('git/commits', {'message':'Integrate exact semantically qualified generic tests on isolated branch','tree':newtree,'parents':[base]}, 'POST')['sha']
    import hashlib
    new = api('git/trees/'+newtree+'?recursive=1')
    if new['truncated']: raise SemanticRejected('incomplete new tree')
    actual = {x['path']:x['sha'] for x in new['tree'] if x['type']=='blob'}
    expected = dict(blobs)
    for p,s in files.items():
        b=s.encode(); expected[p]=hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
    if actual != expected:
        raise SemanticRejected('unexpected integration tree')
    ref = api('git/refs', {'ref':'refs/heads/'+branch,'sha':commit}, 'POST')
    if ref['object']['sha'] != commit: raise SemanticRejected('unexpected ref result')
    print(f'Isolated integrated candidate {commit}; no main merge or deployment.', flush=True)
    with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f: f.write(f'Integrated `{commit}` on `{branch}`. Production gates remain open.\n')


def main():
    manifest = require_env()
    if sys.argv[1:] == ['predecessor']:
        predecessor(manifest)
    elif sys.argv[1] == 'prove':
        directory = Path(sys.argv[2]); data=evidence(manifest, directory)
        (directory/'proof.json').write_text(json.dumps(data,indent=2)+'\n')
    elif sys.argv[1] == 'promote':
        promote(manifest,Path(sys.argv[2]))
    else:
        raise SemanticRejected('unknown phase')

if __name__ == '__main__': main()
