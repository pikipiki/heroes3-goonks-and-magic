import hashlib,json,os,subprocess,tempfile
from pathlib import Path

def require(condition):
    if not condition: raise ValueError('proof authentication failed')

def gh(*args):
    return subprocess.check_output(['gh',*args],stderr=subprocess.DEVNULL,timeout=60)

def verify():
    require(bool(os.getenv('GH_TOKEN')))
    p=json.loads(os.environ['PRIVATE_PROOF_READ_PIN'])
    require(set(p)=={'repo','run','sha','branch','workflow','jobs','artifact','file','digest'})
    require(p['file']=='qualified-batch.json' and p['artifact']=='reviewed-qualified-batch')
    r=json.loads(gh('api',f"repos/{p['repo']}/actions/runs/{p['run']}"))
    require(r['id']==p['run'] and r['repository']['full_name']==p['repo'] and r['head_repository']['full_name']==p['repo'] and r['head_sha']==p['sha'] and r['head_branch']==p['branch'] and r['path']==p['workflow'] and r['status']=='completed' and r['conclusion']=='success' and r['run_attempt']==1 and r['event']=='push')
    j=json.loads(gh('api',f"repos/{p['repo']}/actions/runs/{p['run']}/jobs?per_page=100"))['jobs']
    require(len(j)==len(p['jobs']) and {x['name'] for x in j}==set(p['jobs']) and all(x['conclusion']=='success' and x['head_sha']==p['sha'] and x['run_id']==p['run'] for x in j))
    # Independently exercise Contents read at the immutable revision without printing any response.
    c=json.loads(gh('api',f"repos/{p['repo']}/contents/{p['workflow']}?ref={p['sha']}"))
    require(c['type']=='file' and c['path']==p['workflow'] and len(c['sha'])==40)
    with tempfile.TemporaryDirectory() as d:
        gh('run','download',str(p['run']),'--repo',p['repo'],'--name',p['artifact'],'--dir',d)
        f=Path(d)/p['file']; require(f.is_file() and not f.is_symlink() and f.stat().st_size<2_000_000)
        raw=f.read_bytes(); require(hashlib.sha256(raw).hexdigest()==p['digest'])
        q=json.loads(raw); require(q['run_id']==str(p['run']) and q['isolated_batch_qualified'] is True and q['dispatch_allowed'] is False and q['gate_closed'] is False)
if __name__=='__main__':
    try: verify()
    except Exception: raise SystemExit('Private proof access or identity check failed; no data disclosed.') from None
    print('Private proof identity verified; qualification flags checked; no private data exported.')
