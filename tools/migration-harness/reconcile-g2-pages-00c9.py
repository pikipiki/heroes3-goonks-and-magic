import hashlib
import json
import os
import re
import struct
import subprocess
import sys
import zipfile
from pathlib import Path, PurePosixPath

REPO = os.environ['GITHUB_REPOSITORY']
RUN = 50928782156
REVISION = '00c9a2e7da638bcb3639fb4e347a6bc496b4976a'
BASELINE = '7a1d74e800e2a60c80e315322e8208df595f8005'
SIZES = dict([(320,568),(360,640),(430,932),(568,280),(716,279),(844,390),
              (820,1180),(1180,820),(1024,768),(1366,768)])
IMAGE = re.compile(r'matrix-after-(chromium|webkit)-([a-z0-9-]+)-(fr|en)-([0-9]+)\.png')
REPORT = re.compile(r'(phone|tablet|desktop)-([0-9]+)-(fr|en)(?:-[a-z0-9-]+)?-after\.json')
GROUPS = {
    'gameplay': [('game-menu', 'Compare game menu and gameplay screenshots'),
                 ('battle-camera','Compare vertical battle camera layouts'), ('battle-inspection','Compare battle inspection layouts')],
    'town-campaign': [('town-construction','Compare town construction layouts'), ('campaign','Compare campaign catalogue and score layouts'),
                    ('campaign-dialog-forms','Compare campaign dialog forms'), ('campaign-media','Compare campaign media layouts')],
    'troop-management': [('troop-management','Compare troop management layouts'), ('troop-equipment','Compare troop equipment layouts'),
                        ('commander-level','Compare commander level-up layouts')],
    'hosted': [('hosted-flow','Compare hosted creation and entry layouts'), ('hosted-delete','Compare hosted deletion layouts')],
    'packaged-game': [('henchman','Compare henchman layouts'), ('adventure-loading','Compare adventure loading layouts'),
                     ('hero-exchange-split','Compare hero exchange split layouts'), ('online-login','Compare online login layouts'),
                     ('online-notices','Compare online catalogue and invite feedback')],
}

def sha(data): return hashlib.sha256(data).hexdigest()

def run(*args, **kwargs):
    return subprocess.check_output(['gh',*args],timeout=150,**kwargs)

def api(path): return json.loads(run('api',f'repos/{REPO}/{path}'))

def job_proof(group):
    info=json.loads(run('run','view',str(RUN),'-R',REPO,'--json','headSha,headBranch,attempt,conclusion,jobs'))
    assert (info['headSha'],info['headBranch'],info['attempt'],info['conclusion'])==(REVISION,'main',2,'success')
    [job]=[item for item in info['jobs'] if item['name']=='Verify '+group]
    assert job['conclusion']=='success'
    log=run('api','--allow-escape-sequences',f'repos/{REPO}/actions/jobs/{job["databaseId"]}/logs').decode()
    assert f'Visual reference: {BASELINE}' in log or f'GOONK_VISUAL_REFERENCE_SHA: {BASELINE}' in log
    assert any(step['name']=='Verify the deployed public files' and step['conclusion']=='success' for item in info['jobs'] for step in item['steps'])
    return job,log

def acquire(name, job, log, path):
    numbers=re.findall(fr'Artifact {re.escape(name)}\.zip successfully finalized\. Artifact ID (\d+)',log)
    assert len(numbers)==1,(job['name'],name,numbers)
    [number]=numbers
    print('Authenticating published archive',name,number,flush=True)
    artifact=api(f'actions/artifacts/{number}')
    assert artifact['id']==int(number) and artifact['name']==name and not artifact['expired']
    assert artifact['workflow_run']['id']==RUN and artifact['workflow_run']['head_sha']==REVISION
    checksum=artifact['digest'].removeprefix('sha256:')
    assert re.fullmatch('[a-f0-9]{64}',checksum) and f'SHA256 digest of uploaded artifact zip is {checksum}' in log
    assert 0<artifact['size_in_bytes']<2*1024**3
    with path.open('wb') as stream:
        subprocess.run(['gh','api',f'repos/{REPO}/actions/artifacts/{number}/zip'],check=True,stdout=stream,timeout=300)
    with path.open('rb') as stream:
        digest=hashlib.file_digest(stream,'sha256').hexdigest()
    assert digest==checksum
    return {'artifact':int(number),'archive_sha256':checksum,'name':name,'job':job['databaseId']}

def safe_names(archive):
    names=archive.namelist()
    assert len(set(names))==len(names)
    for name in names:
        path=PurePosixPath(name)
        assert not path.is_absolute() and '..' not in path.parts and '\\' not in name
        assert archive.getinfo(name).file_size<25*1024*1024,name
    return set(names)

def png(data, width, height):
    assert data.startswith(b'\x89PNG\r\n\x1a\n') and data[12:16]==b'IHDR'
    assert struct.unpack_from('>II',data,16)==(width,height)
    return sha(data)

def observations(archive,names,prefix):
    keys={}
    for name in names:
        if not name.startswith(prefix+'actual/'):
            continue
        filename=PurePosixPath(name).name
        if filename.endswith('-findings-after.json'):
            assert json.loads(archive.read(name))==[]
            continue
        match=REPORT.fullmatch(filename)
        if match:
            _,raw_width,locale=match.groups()
            width=int(raw_width)
            data=archive.read(name)
            report=json.loads(data)
            assert report['before'] is False
            for row in report['samples']:
                assert row['language']==locale and row['viewport']=={'width':width,'height':SIZES[width]}
                assert row['failures']==[]
                key=(row['engine'],row['case'],locale,width)
                keys.setdefault(key,[]).append({'file':name,'sha256':sha(data)})
    return keys

def inspect(archive, catalogue):
    names=safe_names(archive)
    roots=sorted(name for name in names if name.endswith('comparison.json'))
    assert len(roots)>=1
    matched={}
    for name in roots:
        prefix=name.removesuffix('comparison.json')
        raw=archive.read(name)
        report=json.loads(raw)
        if not isinstance(report,dict) or 'results' not in report:
            continue
        marker=prefix+'actual/baseline-sha.txt'
        assert marker in names and archive.read(marker).decode().strip()==REVISION
        assert report['failures']==[]
        measured=observations(archive,names,prefix)
        rows=[]
        seen=set()
        for entry in report['results']:
            match=IMAGE.fullmatch(entry['file'])
            assert match and entry['file'] not in seen and entry['changedPixels']==0
            seen.add(entry['file'])
            browser,case,locale,raw_width=match.groups()
            width=int(raw_width)
            expected_dir='fresh-reference' if entry.get('cachedChangedPixels',0)>0 else 'expected'
            baseline=png(archive.read(prefix+expected_dir+'/'+entry['file']),width,SIZES[width])
            actual=png(archive.read(prefix+'actual/'+entry['file']),width,SIZES[width])
            rows.append({'file':entry['file'],'case':case,'catalogueEntries':catalogue.get(case,[]),'browser':browser,
                         'locale':locale,'width':width,'height':SIZES[width],'referencePath':expected_dir+'/'+entry['file'],
                         'referenceSha256':baseline,'actualSha256':actual,
                         'observations':measured.get((browser,case,locale,width),[])})
        matched[name]={'comparisonSha256':sha(raw),'rows':rows}
    return matched

def main(group, output):
    root=Path('docs/typescript-migration/lots/G2-reconciliation-50638115226.json')
    raw=root.read_bytes()
    assert sha(raw)=='ea1d8574f249d4d7dd56ad1c86073fa7bcde7a8e67a91746d000b6407928a025'
    catalogue={}
    for row in json.loads(raw)['rows']:
        for case in row['documented_identifiers']:
            catalogue.setdefault(case,[]).append(row['entry_id'])
    output.mkdir()
    job,log=job_proof(group)
    receipts=[]
    for name,step in GROUPS[group]:
        [result]=[item for item in job['steps'] if item['name']==step]
        if result['conclusion']=='skipped':
            receipts.append({'name':name,'scope':'no capture produced by the published job'})
            continue
        assert result['conclusion']=='success'
        path=output/'screens.zip'
        proof=acquire(name+'-visual-comparison',job,log,path)
        with zipfile.ZipFile(path) as archive:
            proof['reports']=inspect(archive,catalogue)
        receipts.append(proof)
        path.unlink()
    total=sum(len(result['rows']) for proof in receipts for result in proof.get('reports',{}).values())
    assert total>0
    result={'sourceRun':RUN,'attempt':2,'revision':REVISION,'reference':BASELINE,'group':group,'gateClosed':False,'comparisons':total,'receipts':receipts}
    (output/'catalogue-observations.json').write_text(json.dumps(result,indent=2)+'\n')
    print(group,total,flush=True)

if __name__=='__main__':
    main(sys.argv[1],Path(sys.argv[2]))
