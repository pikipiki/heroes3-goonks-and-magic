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
RUN = int(os.environ['SOURCE_PAGES_RUN'])
REVISION = os.environ['SOURCE_PAGES_REVISION']
assert re.fullmatch('[a-f0-9]{40}', REVISION)
SIZES = dict([(320,568),(360,640),(430,932),(568,280),(716,279),(844,390),
              (820,1180),(1180,820),(1024,768),(1366,768)])
IMAGE = re.compile(r'matrix-after-(chromium|webkit)-([a-z0-9-]+)-(fr|en)-([0-9]+)\.png')
REPORT = re.compile(r'(phone|tablet|desktop)-([0-9]+)-(fr|en)(?:-[a-z0-9-]+)?-after\.json')
GROUPS = {'gameplay', 'town-campaign', 'troop-management', 'hosted', 'packaged-game', 'quality'}
UPLOAD = re.compile(r'Artifact ([A-Za-z0-9-]+)\.zip successfully finalized\. Artifact ID (\d+)')
VISUAL_REFERENCE = re.compile(r'(?:Visual reference|GOONK_VISUAL_REFERENCE_SHA): ([a-f0-9]{40})')

def sha(data): return hashlib.sha256(data).hexdigest()

def run(*args, **kwargs):
    return subprocess.check_output(['gh',*args],timeout=150,**kwargs)

def api(path): return json.loads(run('api',f'repos/{REPO}/{path}'))

def job_proof(group):
    info=json.loads(run('run','view',str(RUN),'-R',REPO,'--json','headSha,headBranch,attempt,conclusion,jobs'))
    assert (info['headSha'],info['headBranch'],info['conclusion'])==(REVISION,'main','success')
    assert all(item['conclusion']=='success' for item in info['jobs'])
    [job]=[item for item in info['jobs'] if item['name']=='Verify '+group]
    assert job['conclusion']=='success'
    log=run('api','--allow-escape-sequences',f'repos/{REPO}/actions/jobs/{job["databaseId"]}/logs').decode()
    [baseline]=sorted(set(VISUAL_REFERENCE.findall(log)))
    assert any(step['name']=='Verify the deployed public files' and step['conclusion']=='success' for item in info['jobs'] for step in item['steps'])
    return job,log,baseline,info['attempt']

def acquire(name, number, job, log, path):
    print(f'{job["name"]}: authenticate {name} ({number})',flush=True)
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
    reports=sorted(name for name in names if name.endswith('comparison.json'))
    matched={}
    unresolved=[]
    for name in reports:
        prefix=name.removesuffix('comparison.json')
        raw=archive.read(name)
        report=json.loads(raw)
        if not isinstance(report,dict) or not isinstance(report.get('results'),list):
            unresolved.append({'report':name,'reason':'comparator schema needs its own reader'})
            continue
        marker=prefix+'actual/baseline-sha.txt'
        if marker not in names:
            unresolved.append({'report':name,'reason':'matrix checkout marker absent'})
            continue
        assert archive.read(marker).decode().strip()==REVISION
        assert report['failures']==[]
        measured=observations(archive,names,prefix)
        rows=[]
        seen=set()
        for entry in report['results']:
            match=IMAGE.fullmatch(entry['file'])
            if not match:
                unresolved.append({'report':name,'file':entry['file'],'reason':'matrix image tuple unsupported'})
                continue
            assert entry['file'] not in seen
            seen.add(entry['file'])
            if entry['changedPixels']!=0:
                unresolved.append({'report':name,'file':entry['file'],'reason':'nonzero pixel difference needs a scoped review'})
                continue
            browser,case,locale,raw_width=match.groups()
            width=int(raw_width)
            if width not in SIZES:
                unresolved.append({'report':name,'file':entry['file'],'reason':'matrix viewport needs its own schema'})
                continue
            expected_dir='fresh-reference' if entry.get('cachedChangedPixels',0)>0 else 'expected'
            baseline=png(archive.read(prefix+expected_dir+'/'+entry['file']),width,SIZES[width])
            actual=png(archive.read(prefix+'actual/'+entry['file']),width,SIZES[width])
            rows.append({'file':entry['file'],'case':case,'catalogueEntries':catalogue.get(case,[]),'browser':browser,
                         'locale':locale,'width':width,'height':SIZES[width],'referencePath':expected_dir+'/'+entry['file'],
                         'referenceSha256':baseline,'actualSha256':actual,
                         'observations':measured.get((browser,case,locale,width),[])})
        matched[name]={'comparisonSha256':sha(raw),'rows':rows}
    if not reports:
        unresolved.append({'reason':'no comparison.json in the archive'})
    return matched,unresolved

def main(group, output):
    root=Path('docs/typescript-migration/lots/G2-reconciliation-50638115226.json')
    raw=root.read_bytes()
    assert sha(raw)=='ea1d8574f249d4d7dd56ad1c86073fa7bcde7a8e67a91746d000b6407928a025'
    catalogue={}
    for row in json.loads(raw)['rows']:
        for case in row['documented_identifiers']:
            catalogue.setdefault(case,[]).append(row['entry_id'])
    output.mkdir()
    assert group in GROUPS
    job,log,baseline,attempt=job_proof(group)
    receipts=[]
    uploads=[(name,number) for name,number in UPLOAD.findall(log) if 'comparison' in name]
    assert uploads and len({name for name,_ in uploads})==len(uploads)
    total=0
    assertions=0
    for name,number in sorted(uploads):
        path=output/'screens.zip'
        proof=acquire(name,number,job,log,path)
        with zipfile.ZipFile(path) as archive:
            proof['reports'],proof['unresolved']=inspect(archive,catalogue)
        receipts.append(proof)
        for report in proof['reports'].values():
            total+=len(report['rows'])
            assertions+=sum(bool(row['observations']) for row in report['rows'])
        path.unlink()
    result={'sourceRun':RUN,'attempt':attempt,'revision':REVISION,'reference':baseline,'group':group,
            'gateClosed':False,'comparisons':total,'rowsWithAssertionRecord':assertions,'receipts':receipts}
    (output/'catalogue-observations.json').write_text(json.dumps(result,indent=2)+'\n')
    print(group,total,flush=True)

if __name__=='__main__':
    main(sys.argv[1],Path(sys.argv[2]))
