"""Synthetic only: initialize one ledger, two independent runners contend, audit.
No DeepSeek credentials, calls, real charges, or candidate execution.
"""
from __future__ import annotations
from base64 import b64encode
import hashlib
import os
import re
import sys
import time
from github_json import GitHubJSON, GitHubDemoError
from github_budget_store import BudgetPolicy, GitHubBudgetStore, genesis_payload, LEDGER_PATH, APPEND_MUTATION
from one_shot_claim import ClaimIntent, ClaimRecord, ClaimRejected
REPO='pikipiki/heroes3-goonks-and-magic'

def output(name, value):
    with open(os.environ['GITHUB_OUTPUT'],'a',encoding='utf-8') as f:
        f.write(f'{name}={value}\n')

def main():
    if os.environ.get('GITHUB_REPOSITORY')!=REPO or os.environ.get('GITHUB_REF')!='refs/heads/quality/harness-shared-budget-20261220':
        raise GitHubDemoError('wrong dedicated synthetic branch')
    run=os.environ['GITHUB_RUN_ID']; attempt=os.environ['GITHUB_RUN_ATTEMPT']; base=os.environ['GITHUB_SHA']
    if re.fullmatch(r'[0-9]{1,20}',run) is None or attempt!='1' or re.fullmatch(r'[0-9a-f]{40}',base) is None:
        raise GitHubDemoError('invalid synthetic run or rerun refused')
    branch='budget-ledger/synthetic-'+run
    policy=BudgetPolicy('synthetic-'+run,'synthetic-account','synthetic-project','synthetic-v1',100,4)
    client=GitHubJSON(os.environ['GH_TOKEN'])
    phase=sys.argv[1]
    if phase=='init':
        created=client.post('/repos/'+REPO+'/git/refs',{'ref':'refs/heads/'+branch,'sha':base})
        if created.get('ref')!='refs/heads/'+branch or created.get('object',{}).get('sha')!=base:
            raise GitHubDemoError('unexpected new ref')
        data=client.execute(APPEND_MUTATION,{'input':{'branch':{'repositoryNameWithOwner':REPO,'branchName':branch},'expectedHeadOid':base,'message':{'headline':'Initialize synthetic budget only'},'fileChanges':{'additions':[{'path':LEDGER_PATH,'contents':b64encode(genesis_payload(policy)).decode('ascii')}]},'clientMutationId':'synthetic-genesis-'+run}})
        if 'errors' in data: raise GitHubDemoError('genesis mutation failed')
        value=data.get('data',{}).get('createCommitOnBranch',{}); genesis=value.get('commit',{}).get('oid')
        if not isinstance(genesis,str) or not re.fullmatch(r'[0-9a-f]{40}',genesis): raise GitHubDemoError('genesis commit missing')
        store=GitHubBudgetStore(client.execute,repository=REPO,branch=branch,genesis_oid=genesis,policy=policy,clock=lambda:int(time.time()))
        if store.audit().claim_count != 0: raise GitHubDemoError('new ledger not empty')
        output('genesis',genesis)
        print('Synthetic ledger created; no provider charge.')
        return
    genesis=os.environ['GENESIS_OID']
    store=GitHubBudgetStore(client.execute,repository=REPO,branch=branch,genesis_oid=genesis,policy=policy,clock=lambda:int(time.time()))
    if phase in ('a','b'):
        now=int(time.time())
        intent=ClaimIntent('synthetic-'+run+'-'+phase,policy.account,policy.project,hashlib.sha256(phase.encode()).hexdigest(),'synthetic-model',policy.policy_revision,10,10,0,3,3,60,run,1,now-10,now+180)
        try: granted=store.claim_once(ClaimRecord(intent,intent.digest,now))
        except ClaimRejected: granted=False
        output('granted','true' if granted is True else 'false')
        print('Synthetic reservation '+('acknowledged' if granted is True else 'denied; no retry'))
    elif phase=='audit':
        audit=store.audit(); acknowledged=[os.environ['GRANTED_A'],os.environ['GRANTED_B']]
        if acknowledged.count('true')!=1 or acknowledged.count('false')!=1 or audit.claim_count !=1 or audit.cap_nano_usd!=100 or audit.reserved_nano_usd!=60 or audit.remaining_nano_usd!=40:
            raise GitHubDemoError('shared budget concurrency proof failed')
        print('Verified: two independent runners; one reservation, 60 of 100 dummy units; 40 left. No provider charge.')
    else: raise GitHubDemoError('invalid demo phase')

if __name__=='__main__':
    main()
