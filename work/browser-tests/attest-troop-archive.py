import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import zipfile

ROOT = Path(sys.argv[1])
REPO = sys.argv[2]
RUN = 50928782156
REVISION = '00c9a2e7da638bcb3639fb4e347a6bc496b4976a'
REFERENCE = '7a1d74e800e2a60c80e315322e8208df595f8005'
ENGINE = 'c7bfc89ec53d8fc14abe5cc0aa65acfb06fffcfa7fcc781de67331d109b4b061'
NATIVE = 157246013276
VISUAL = 157246024126
ARTIFACTS = {
    'deploy-native': (17495023264, 'troop-deployment-native-checks', 'a0d17084b23987041cd3a4eb348b4f74c1ae1f134ca3def14ee8a677aab3692a', NATIVE),
    'equipment-native': (17495737111, 'troop-equipment-native-checks', 'a418f3f17fb92e634fb4835af2e06f0bb17a4804958ac43a3bc5bb716456057e', NATIVE),
    'deploy-visual': (17494194850, 'troop-management-visual-comparison', '4f2ebdd2b8f19d64ab19e317d2e98fa62bcbff20df699c362d0a66ebdecfb13f', VISUAL),
    'equipment-visual': (17495400131, 'troop-equipment-visual-comparison', 'f4f06cdb3b9317ec96f83f0a41c44330e58562141f71d4f2cce9ef1fadc97aac', VISUAL),
}
CASES = {
    'deploy-visual': {'hero-troop-deploy-ready'},
    'equipment-visual': {'hero-troop-items-equip', 'hero-troop-items-remove'},
}

def api(*arguments):
    return subprocess.check_output(['gh', 'api', *arguments], timeout=100)

def digest(value):
    return hashlib.sha256(value).hexdigest()

def artifact_path(label, details, log):
    number, name, sha256, _job = details
    assert f'Artifact {name}.zip successfully finalized. Artifact ID {number}' in log
    assert f'SHA256 digest of uploaded artifact zip is {sha256}' in log
    description = json.loads(api(f'repos/{REPO}/actions/artifacts/{number}'))
    assert description['name'] == name and description['digest'] == 'sha256:' + sha256
    destination = ROOT / (label + '.zip')
    with destination.open('wb') as stream:
        subprocess.run(['gh','api',f'repos/{REPO}/actions/artifacts/{number}/zip'], stdout=stream, timeout=100, check=True)
    with destination.open('rb') as stream:
        assert hashlib.file_digest(stream, 'sha256').hexdigest() == sha256
    return destination

def native_observations(label, path):
    cases = {}
    with zipfile.ZipFile(path) as archive:
        for browser, locale in [('chromium','fr'),('webkit','en')]:
            raw = archive.read(f'{browser}/result.json')
            report = json.loads(raw)
            assert (report['browserName'],report['language']) == (browser,locale)
            assert report['engine']['sha256'] == ENGINE and report['errors'] == []
            if label == 'deploy-native':
                before, after = report['before'],report['after']
                target,troop = report['target'],report['troop']
                next_target = next(tile for tile in after['targets'] if tile['direction']==target['direction'])
                next_troop = next(unit for unit in after['troops'] if unit['slot']==troop['slot'])
                assert after['revision'] == before['revision']+1
                assert before['heroId'] == after['heroId']
                assert target['available'] and not next_target['available']
                assert next_troop['count'] == troop['count']-1
                cases[browser]={'revision':[before['revision'],after['revision']], 'troop_count':[troop['count'],next_troop['count']], 'tile_available':[True,False], 'report_sha256':digest(raw)}
            else:
                observed = report['attack']
                assert observed == {'initial':14,'equipped':17,'restored':14}
                cases[browser]={'attack':observed,'report_sha256':digest(raw)}
    return cases

def capture_rows(label, path):
    wanted = CASES[label]
    with zipfile.ZipFile(path) as archive:
        assert archive.read('actual/baseline-sha.txt').decode().strip() == REVISION
        if 'expected/baseline-sha.txt' in archive.namelist():
            assert archive.read('expected/baseline-sha.txt').decode().strip() == REFERENCE
        raw=archive.read('comparison.json')
        summary=json.loads(raw)
        assert summary['failures'] == []
        selected = {}
        for name in archive.namelist():
            if not re.fullmatch(r'actual/(?:phone|tablet)-[0-9]+-(?:fr|en)-after\.json',name):
                continue
            report_bytes=archive.read(name)
            for sample in json.loads(report_bytes)['samples']:
                case=sample['case']
                if case not in wanted:
                    continue
                assert sample['failures']==[]
                browser,locale,width=sample['engine'],sample['language'],sample['viewport']['width']
                key=f'matrix-after-{browser}-{case}-{locale}-{width}.png'
                assert key not in selected
                selected[key]={'case':case,'browser':browser,'locale':locale,'viewport':sample['viewport'], 'assertion_report_sha256':digest(report_bytes)}
        assert len(selected) == 32*len(wanted)
        comparisons = {row['file']:row['changedPixels'] for row in summary['results']}
        for name,row in selected.items():
            assert comparisons[name]==0
            for role in ('actual','expected'):
                image=archive.read(f'{role}/{name}')
                assert image.startswith(b'\x89PNG\r\n\x1a\n')
                row[role+'_sha256']=digest(image)
        return {'comparison_sha256':digest(raw),'case_samples':selected,'pairs':len(selected),'validated_images':2*len(selected)}

release=json.loads(api(f'repos/{REPO}/actions/runs/{RUN}/attempts/2'))
assert release['head_sha']==REVISION and release['conclusion']=='success'
logs={}
for job in (NATIVE,VISUAL):
    report=json.loads(api(f'repos/{REPO}/actions/jobs/{job}'))
    assert report['head_sha']==REVISION and report['run_id']==RUN and report['conclusion']=='success' and report['run_attempt']==2
    succeeded={step['name'] for step in report['steps'] if step['conclusion']=='success'}
    required=({'Test and build the public game','Upload native troop deployment checks','Upload native troop equipment checks'} if job==NATIVE else {'Compare troop management layouts','Compare troop equipment layouts'})
    assert required<=succeeded
    logs[job]=api('--allow-escape-sequences',f'repos/{REPO}/actions/jobs/{job}/logs').decode()
assert f'GOONK_VISUAL_REFERENCE_SHA: {REFERENCE}' in logs[VISUAL]
assert logs[NATIVE].count('PASS native split, bulk transfers in both directions, and retention of the last creature')==2
for browser,locale in [('chromium','fr'),('webkit','en')]:
    assert f'Checking town army transfer on {browser}' in logs[NATIVE]
    assert f'Native deployment and cancellation passed in {browser} ({locale})' in logs[NATIVE]

receipt={
    'run':RUN, 'attempt':2, 'revision':REVISION, 'reference':REFERENCE, 'engine_sha256':ENGINE,
    'transfer_native_log_sha256':digest(logs[NATIVE].encode()), 'reports':{},
}
for label, details in ARTIFACTS.items():
    number,name,sha256,job=details
    path=artifact_path(label,details,logs[job])
    scope=native_observations(label,path) if label.endswith('-native') else capture_rows(label,path)
    receipt['reports'][label]={'artifact':number,'name':name,'sha256':sha256,'job':job,'scope':scope}
    path.unlink()
(ROOT/'archival-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
