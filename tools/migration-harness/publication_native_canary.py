"""Credential-free input, native-GITHUB_TOKEN publication transport canary.

Only a static innocuous marker on a pre-provisioned disposable publication ref.
No candidate/private data, no product changes, no merge, no deployment.
"""
import base64
import json
import os
import re
import subprocess
import sys

REPO='pikipiki/heroes3-goonks-and-magic'
SOURCE='quality/native-token-publication-canary-20261221'
VERIFY_SOURCE='quality/native-token-publication-verification-20261221'
DEST='quality/published-native-token-canary-20261221'
BASE='e04a46e8b5d590566922052f26256538948a45c0'
PATH='docs/typescript-migration/lots/NATIVE-TOKEN-TRANSPORT-MARKER.md'
MARKER=b'# Native GitHub token transport marker\n\nSynthetic publication transport qualification only. No product gate, no deployment.\n'
WORKFLOW='.github/workflows/publication-native-token-canary.yml'
OID=re.compile(r'[0-9a-f]{40}\Z')
Q='mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{oid parents(first:2){totalCount nodes{oid}}} ref{name prefix} clientMutationId}}'

def check(ok,msg):
    if not ok:raise RuntimeError(msg)

def gh(*args,body=None):
    try:r=subprocess.run(['gh','api',*args],input=body,capture_output=True,timeout=40,check=False)
    except (OSError,subprocess.TimeoutExpired):raise RuntimeError('GitHub outcome uncertain; reconcile, never retry') from None
    check(r.returncode==0 and len(r.stdout)<=3_000_000,'GitHub request refused or ambiguous; never retry automatically');return json.loads(r.stdout)

def ref(branch):
    v=gh(f'repos/{REPO}/git/ref/heads/{branch}');check(v['ref']=='refs/heads/'+branch and v['object']['type']=='commit','wrong ref');return v['object']['sha']

def context():
    check(os.environ.get('GITHUB_REPOSITORY')==REPO and os.environ.get('GITHUB_REF') in ('refs/heads/'+SOURCE,'refs/heads/'+VERIFY_SOURCE) and os.environ.get('GITHUB_RUN_ATTEMPT')=='1','untrusted qualification context')
    check(ref(os.environ['GITHUB_REF'][11:])==os.environ.get('GITHUB_SHA'),'source ref drift')

def publish():
    context();check(os.environ.get('GITHUB_EVENT_NAME')=='push','canary publish only on trusted push');check(os.environ.get('GITHUB_REF')=='refs/heads/'+SOURCE,'canary publish only on original writer ref');check(ref(DEST)==BASE,'destination changed, do not repeat')
    nonce='native-token-canary-'+os.environ['GITHUB_RUN_ID'];i={'branch':{'repositoryNameWithOwner':REPO,'branchName':DEST},'expectedHeadOid':BASE,'clientMutationId':nonce,'message':{'headline':'Qualify native GitHub Actions token on disposable branch'},'fileChanges':{'additions':[{'path':PATH,'contents':base64.b64encode(MARKER).decode('ascii')}]}}
    v=gh('graphql','--input','-',body=json.dumps({'query':Q,'variables':{'input':i}}).encode());check(not v.get('errors'),'uncertain GraphQL publication');r=v['data']['createCommitOnBranch'];c=r['commit'];check(r['clientMutationId']==nonce and r['ref']=={'name':DEST,'prefix':'refs/heads/'} and c['parents']=={'totalCount':1,'nodes':[{'oid':BASE}]} and OID.fullmatch(c['oid']),'invalid mutation receipt');check(ref(DEST)==c['oid'],'publication head mismatch')
    with open(os.environ['GITHUB_OUTPUT'],'a') as f:f.write('published_sha='+c['oid']+'\n')
    print('Native token publication verified:',c['oid'])

def verify(published):
    context();check(OID.fullmatch(published) and ref(DEST)==published,'invalid published head');c=gh(f'repos/{REPO}/commits/{published}');check(c['sha']==published and [p['sha'] for p in c['parents']]==[BASE] and [f['filename'] for f in c['files']]==[PATH] and c['files'][0]['status']=='added','unexpected published change')
    b=gh(f'repos/{REPO}/contents/{PATH}?ref={published}');check(b['type']=='file' and b['encoding']=='base64' and base64.b64decode(b['content'])==MARKER,'wrong synthetic marker')
    repo=gh(f'repos/{REPO}');check(repo['default_branch']=='main','unexpected default branch')
    # Compare against the default branch tree without requesting any private data.
    rows=gh(f'repos/{REPO}/contents/.github/workflows?ref=main');check(type(rows) is list and len(rows)<1000,'incomplete workflow directory')
    installed=any(x['path']==WORKFLOW for x in rows)
    print(json.dumps({'native_token_write':True,'successor_read_only':True,'dispatch_registered_on_default':installed,'gate_closed':False,'deployment':False,'published_sha':published}))

if __name__=='__main__':
    if sys.argv[1:]==['publish']:publish()
    elif len(sys.argv)==3 and sys.argv[1]=='verify':verify(sys.argv[2])
    else:raise SystemExit('invalid command')
