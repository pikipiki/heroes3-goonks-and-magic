import hashlib
import json
import re
import struct
import sys
import zipfile
from pathlib import Path, PurePosixPath

BASE = 'e04a46e8b5d590566922052f26256538948a45c0'
HEAD = '7a1d74e800e2a60c80e315322e8208df595f8005'
WIDTH_HEIGHT = {320:568, 360:640, 430:932, 568:280, 716:279, 844:390,
                820:1180, 1180:820, 1024:768, 1366:768}
IMAGE = re.compile(r'matrix-after-(chromium|webkit)-([a-z0-9-]+)-(fr|en)-([0-9]+)\.png')
SAMPLE = re.compile(r'(phone|tablet|desktop)-([0-9]+)-(fr|en)(?:-[a-z0-9-]+)?-after\.json')

def digest(data):
    return hashlib.sha256(data).hexdigest()

def verify_zip_names(archive):
    names=archive.namelist()
    assert len(set(names))==len(names)
    for name in names:
        path=PurePosixPath(name)
        assert not path.is_absolute() and '..' not in path.parts and '\\' not in name
        assert archive.getinfo(name).file_size<16*1024*1024,name
    return names

def samples(archive,names):
    observations={}
    for path in names:
        filename=PurePosixPath(path).name
        if filename.endswith('-findings-after.json'):
            assert json.loads(archive.read(path)) == []
            continue
        match=SAMPLE.fullmatch(filename)
        if not path.startswith('actual/') or not match:
            continue
        _,width,language=match.groups()
        width=int(width)
        data=archive.read(path)
        doc=json.loads(data)
        assert doc['before'] is False
        for row in doc['samples']:
            assert row['language']==language
            assert row['viewport']=={'width':width,'height':WIDTH_HEIGHT[width]}
            assert row['failures']==[],(path,row['case'])
            key=(row['engine'],row['case'],language,width)
            observations.setdefault(key,[]).append({'file':path,'sha256':digest(data)})
    return observations

def png_digest(data,width,height):
    assert data.startswith(b'\x89PNG\r\n\x1a\n') and data[12:16]==b'IHDR'
    assert struct.unpack_from('>II',data,16)==(width,height)
    return digest(data)

def catalogue_cases(path):
    raw=path.read_bytes()
    assert digest(raw)=='ea1d8574f249d4d7dd56ad1c86073fa7bcde7a8e67a91746d000b6407928a025'
    existing=json.loads(raw)
    assert existing['sha']==BASE
    result={}
    for row in existing['rows']:
        for name in row['documented_identifiers']:
            result.setdefault(name,[]).append(row['entry_id'])
    return result

def reconcile(archive,by_case):
    names=verify_zip_names(archive)
    assert archive.read('actual/baseline-sha.txt').decode().strip()==HEAD
    raw=archive.read('comparison.json')
    report=json.loads(raw)
    assert report['failures']==[]
    observations=samples(archive,names)
    measured=[]
    seen=set()
    for entry in report['results']:
        file=entry['file']
        match=IMAGE.fullmatch(file)
        assert match and file not in seen and entry['changedPixels']==0,file
        seen.add(file)
        engine,case,language,width=match.groups()
        width=int(width)
        height=WIDTH_HEIGHT[width]
        expected=png_digest(archive.read('expected/'+file),width,height)
        actual=png_digest(archive.read('actual/'+file),width,height)
        measured.append({'file':file,'case':case,'browser':engine,'locale':language,
                         'viewport':{'width':width,'height':height},
                         'catalogue_links':by_case.get(case,[]),
                         'expected_sha256':expected,'actual_sha256':actual,
                         'changed_pixels':0,
                         'candidate_observations':observations.get((engine,case,language,width),[])})
    assert len(measured)==len(seen) and len(measured)>1000
    return measured,digest(raw)

def main(archive_path,catalogue_path,output_path):
    with zipfile.ZipFile(archive_path) as bundle:
        links=catalogue_cases(catalogue_path)
        report,sha=reconcile(bundle,links)
    result={'source_run':50907106465,'source_job':157147949073,'candidate_sha':HEAD,
            'reference_sha':BASE,'comparison_sha256':sha,'gate_closed':False,
            'comparison_count':len(report),'exact_catalogue_link_count':sum(bool(row['catalogue_links']) for row in report),
            'assertion_report_count':sum(bool(row['candidate_observations']) for row in report),
            'rows':report}
    output_path.write_text(json.dumps(result,indent=2)+'\n')

if __name__=='__main__':
    main(*(Path(argument) for argument in sys.argv[1:]))
