"""Read-only qualification of automatic planning from authenticated native CI.

This executable intentionally does not hold credentials for model generation or
execute candidate code. The policy pin is supplied by the trusted workflow.
"""
import argparse,json,subprocess
from pathlib import Path
from diagnostic_plan import derive,sha,require
from durable_orchestrator import SQLiteCheckpoint,run
from plan_engine import digest


def main():
    p=argparse.ArgumentParser();p.add_argument('pin');p.add_argument('artifact');p.add_argument('output');p.add_argument('--root',default='.');args=p.parse_args()
    pin=json.loads(Path(args.pin).read_bytes());artifact=Path(args.artifact);out=Path(args.output);out.mkdir(exist_ok=False)
    base=pin['revision'];repo=pin['repository'];run_id=pin['run']
    def api(suffix):return json.loads(subprocess.check_output(['gh','api',f'repos/{repo}/actions/runs/{run_id}{suffix}'],timeout=60))
    r=api('');jobs=api('/jobs?per_page=100')
    require(r['id']==run_id and r['head_sha']==base and r['head_branch']==pin['branch'] and r['path']==pin['workflow'] and r['repository']['full_name']==repo and r['head_repository']['full_name']==repo and r['event']=='push' and r['run_attempt']==1 and r['status']=='completed' and r['conclusion']=='success','CI origin mismatch')
    require(jobs['total_count']==len(jobs['jobs'])==len(pin['jobs']) and {j['name'] for j in jobs['jobs']}==set(pin['jobs']) and all(j['run_id']==run_id and j['head_sha']==base and j['status']=='completed' and j['conclusion']=='success' for j in jobs['jobs']),'CI jobs mismatch')
    raw={name:(artifact/name).read_bytes() for name in ('diagnostic.json','coverage-final.json','coverage-summary.json')}
    require(all(sha(v)==pin['artifact_hashes'][k] for k,v in raw.items()),'pinned artifact mismatch')
    source_hashes={}
    for name,rel in pin['sources'].items():
        path=Path(args.root)/rel;require(path.is_file() and not path.is_symlink(),'missing source');source_hashes[name]=sha(path.read_bytes())
    drafts=derive(base,raw['diagnostic.json'],raw['coverage-final.json'],raw['coverage-summary.json'],source_hashes=source_hashes)
    require(drafts,'no actionable draft')
    by_id={d['id']:d for d in drafts};ids=list(by_id)
    profile={'version':1,'tasks':[{'id':'authenticate-diagnostic','needs':[],'adapter':'read-only','resource':'diagnostic'}]+[{'id':i,'needs':['authenticate-diagnostic'],'adapter':'read-only','resource':i} for i in ids]+[{'id':'assemble-draft-wave','needs':ids,'adapter':'read-only','resource':'queue'}]};h=digest(profile)
    store=SQLiteCheckpoint.provision(out/'checkpoint.sqlite',profile,base)
    def build(task,revision,profile_hash,deps):
        return {'revision':revision,'profile':profile_hash,'task':task['id'],'diagnostic_sha256':sha(raw['diagnostic.json']),'draft':by_id.get(task['id']),'dependencies':sorted(deps)}
    def expected(intent):
        task=intent['task']; manifest=intent['manifest'];require(manifest==build(next(t for t in profile['tasks'] if t['id']==task),base,h,intent['dependencies']),'invalid manifest')
        result={'intent':intent['id'],'task':task,'diagnostic_sha256':sha(raw['diagnostic.json']),'scope':'planning-only'}
        if task in by_id: result['draft']=by_id[task]
        if task=='assemble-draft-wave':result['draft_ids']=ids
        return result
    def work(intent):return expected(intent)
    def authenticate(intent,report):
        require(report==expected(intent),'unbound planning proof');return {'revision':base,'profile':h,'status':'qualified','proof_sha256':digest(report)}
    events=[]
    def emit(event):events.append(event);print(json.dumps(event,sort_keys=True),flush=True)
    result=run(profile,base,store,builders={'read-only':build},workers={'read-only':work},authenticate=authenticate,recover=lambda i:None,emit=emit)
    require(result=='complete','planning loop did not finish')
    require(run(profile,base,SQLiteCheckpoint(out/'checkpoint.sqlite'),builders={'read-only':build},workers={'read-only':lambda i: (_ for _ in ()).throw(RuntimeError('replay'))},authenticate=authenticate,recover=lambda i:None)=='complete','resume failed')
    (out/'planning-result.json').write_text(json.dumps({'source_run':run_id,'revision':base,'drafts':drafts,'events':events,'decision':'drafts_ready_for_trusted_review','dispatch_allowed':False,'product_gate_closed':False},indent=2)+'\n')

if __name__=='__main__':main()
