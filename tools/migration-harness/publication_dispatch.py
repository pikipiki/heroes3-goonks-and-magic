"""Bounded explicit successor dispatch. Trusted controller supplies policy and proofs.

Dispatch is a one-shot side effect. Persist a claim first; an ambiguous response
must be reconciled by exact authenticated run identity rather than retried.
No deployment workflow, provider or private artifact data is accepted.
"""
import hashlib,json,re
REPO='pikipiki/heroes3-goonks-and-magic'
WORKFLOW='migration-control-qualification.yml'
REF=re.compile(r'quality/[a-z0-9][a-z0-9_-]{0,100}\Z')
OID=re.compile(r'[0-9a-f]{40}\Z')
DIGEST=re.compile(r'[0-9a-f]{64}\Z')

class DispatchBlocked(RuntimeError):pass

def require(ok,message):
    if not ok:raise DispatchBlocked(message)

def sha(value):return hashlib.sha256(json.dumps(value,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()

def intent(policy,plan):
    require(type(policy) is dict and set(policy)=={'repository','workflow','ref','max_cycles'} and policy['repository']==REPO and policy['workflow']==WORKFLOW and isinstance(policy['ref'],str) and REF.fullmatch(policy['ref']) and type(policy['max_cycles']) is int and 1<=policy['max_cycles']<=100,'untrusted dispatch policy')
    require(type(plan) is dict and set(plan)=={'revision','proof_sha256','cycle','next_task','qualified','budget_reserved'} and isinstance(plan['revision'],str) and OID.fullmatch(plan['revision']) and isinstance(plan['proof_sha256'],str) and DIGEST.fullmatch(plan['proof_sha256']) and type(plan['cycle']) is int and 0<=plan['cycle']<policy['max_cycles'] and isinstance(plan['next_task'],str) and re.fullmatch(r'[A-Za-z0-9_-]{1,80}',plan['next_task']) and plan['qualified'] is True and plan['budget_reserved'] is True,'unqualified or exhausted successor plan')
    return sha({'policy':policy,'plan':plan})

def dispatch(policy,plan,*,authenticate,default_workflows,read_ref,claim,send):
    ident=intent(policy,plan);require(authenticate(plan) is True,'unverified predecessor proof or budget')
    require('.github/workflows/'+WORKFLOW in default_workflows(),'successor workflow not registered on default branch')
    require(read_ref(policy['ref'])==plan['revision'],'successor ref drift')
    # claim is durable compare-and-swap, not a local in-memory flag in production.
    require(claim(ident) is True,'dispatch already claimed; reconcile only')
    payload={'ref':policy['ref'],'inputs':{'intent_id':ident,'revision':plan['revision'],'proof_sha256':plan['proof_sha256'],'next_task':plan['next_task'],'cycle':str(plan['cycle']+1)}}
    result=send(f'/repos/{REPO}/actions/workflows/{WORKFLOW}/dispatches',payload)
    require(result==204,'dispatch ambiguous or rejected; reconcile, never retry');return {'intent_id':ident,'status':'accepted_unverified','gate_closed':False}
