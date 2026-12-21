"""Persist orchestration state on an isolated append-only ref, never on project main."""
import base64, hashlib, json, os, re, subprocess, sys
from pathlib import Path
REPO='pikipiki/heroes3-goonks-and-magic'
BRANCH='quality/migration-control-state-20261221'

def api(path,data=None,method=None):
    cmd=['gh','api','repos/'+REPO+'/'+path]
    if method:cmd+=['-X',method]
    if data is not None:cmd+=['--input','-']
    return json.loads(subprocess.check_output(cmd,input=json.dumps(data).encode() if data is not None else None,timeout=40))

def main():
    if os.environ.get('GITHUB_REPOSITORY')!=REPO or os.environ.get('GITHUB_REF')!='refs/heads/quality/global-orchestrator-20261221' or os.environ.get('GITHUB_RUN_ATTEMPT')!='1':raise RuntimeError('wrong state writer context')
    path=Path(sys.argv[1]);raw=path.read_bytes();state=json.loads(raw);run=os.environ['GITHUB_RUN_ID']
    if (len(raw)>1_000_000 or state.get('run')!=run or not re.fullmatch(r'[0-9]+',run) or state.get('head')!=os.environ['GITHUB_SHA'] or state.get('production_migration_allowed') is not False or state.get('automatic_merge') is not False or state.get('remaining_claims')!=0):raise RuntimeError('invalid state artifact')
    refpath='git/ref/heads/'+BRANCH
    r=subprocess.run(['gh','api','repos/'+REPO+'/'+refpath],capture_output=True,timeout=30)
    if r.returncode==0:
        parent=json.loads(r.stdout)['object']['sha']; tree=api('git/commits/'+parent)['tree']['sha']; existing=api('git/trees/'+tree+'?recursive=1');
        if existing['truncated'] or any(x['type']=='blob' and not (x['path']=='state.json' or re.fullmatch(r'history/[0-9]+\.json',x['path'])) for x in existing['tree']): raise RuntimeError('unexpected state tree')
        if any(x['path']==f'history/{run}.json' for x in existing['tree']):raise RuntimeError('state already recorded')
        parent_args={'base_tree':tree};parents=[parent]
    elif b'404' in r.stderr:parent_args={};parents=[]
    else:raise RuntimeError('state ref lookup failed')
    content=raw.decode(); files=['state.json',f'history/{run}.json'];newtree=api('git/trees',{**parent_args,'tree':[{'path':p,'mode':'100644','type':'blob','content':content} for p in files]},'POST')['sha']
    commit=api('git/commits',{'message':'Persist immutable global migration checkpoint '+run,'tree':newtree,'parents':parents},'POST')['sha']
    expected=hashlib.sha1(f'blob {len(raw)}\0'.encode()+raw).hexdigest();actual=api('git/trees/'+newtree+'?recursive=1');blobs={x['path']:x['sha'] for x in actual['tree'] if x['type']=='blob'}
    if actual['truncated'] or any(blobs.get(p)!=expected for p in files):raise RuntimeError('state hash mismatch')
    if parents:ref=api('git/refs/heads/'+BRANCH,{'sha':commit,'force':False},'PATCH')
    else:ref=api('git/refs',{'ref':'refs/heads/'+BRANCH,'sha':commit},'POST')
    if ref['object']['sha']!=commit:raise RuntimeError('state ref mismatch')
    print('State persisted:',commit,hashlib.sha256(raw).hexdigest(),flush=True)
if __name__=='__main__':main()
