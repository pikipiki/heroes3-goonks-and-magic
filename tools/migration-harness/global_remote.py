"""Remote global quality controller: exact plan, read-only diagnostics and state artifact."""
import json, os, sys
from pathlib import Path
from migration_orchestrator import digest, plan, visual_queue, lifecycle_queue, reconcile, OrchestrationRejected
ROOT=Path(__file__).resolve().parents[2]
PLAN=ROOT/'tools/migration-harness/global-plan.json'
REPO='pikipiki/heroes3-goonks-and-magic'

def load_plan():
    p=json.loads(PLAN.read_text())
    if (p['version']!=1 or p['remaining_claims']!=0 or p['claim_limit']!=12 or p['branch']!='quality/global-orchestrator-20261221'
            or os.environ.get('GITHUB_REPOSITORY')!=REPO or os.environ.get('GITHUB_REF')!='refs/heads/'+p['branch']
            or os.environ.get('GITHUB_RUN_ATTEMPT')!='1' or os.environ.get('DEEPSEEK_API_KEY')):
        raise OrchestrationRejected('expired or unauthorized plan')
    for path,sha in p['proofs'].items():
        if digest(ROOT/path)!=sha:raise OrchestrationRejected('historical evidence drift')
    return p

def write(path,data):
    path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(data,indent=2)+'\n')

def main():
    p=load_plan();phase=sys.argv[1];temp=Path(os.environ['RUNNER_TEMP'])
    if phase=='plan':
        state=plan([],[],p['remaining_claims']);write(temp/'global-plan-state.json',state)
        print(json.dumps(state),flush=True)
        with open(os.environ['GITHUB_OUTPUT'],'a') as f:
            for name in ('scope-and-coverage','visual-proof-inventory','lifecycle-proof-inventory','lint-proof-reconciliation'):
                f.write(name.replace('-','_')+'='+str(name in state['ready']).lower()+'\n')
    elif phase=='visual':
        path='docs/typescript-migration/lots/G2-reconciliation-50638115226.json';state=visual_queue(json.loads((ROOT/path).read_text()));write(temp/'visual-backlog.json',state);print('G2 pending exact policy and Playwright observations:',state['count'])
    elif phase=='lifecycle':
        path='docs/typescript-migration/lots/G4-historical-occurrence-inventory.json';state=lifecycle_queue(json.loads((ROOT/path).read_text()));write(temp/'lifecycle-backlog.json',state);print('G4 pending runtime ownership/cleanup observations:',state['count'])
    elif phase=='reconcile':
        jobs=json.loads(os.environ['JOB_RESULTS'])
        def read(path):return json.loads(path.read_text()) if path.is_file() else None
        inv=read(temp/'global-final'/'expanded-gates.json');visual=read(temp/'visual'/'visual-backlog.json');life=read(temp/'lifecycle'/'lifecycle-backlog.json')
        state=reconcile(jobs,inv,visual,life,p['remaining_claims']);state.update({'base':p['base'],'head':os.environ['GITHUB_SHA'],'run':os.environ['GITHUB_RUN_ID'],'plan_sha256':digest(PLAN)})
        write(temp/'global-state.json',state)
        summary={'completed':state['completed_tasks'],'failed':state['failed_tasks'],'next':state['next'],'gates':{g:v['status'] for g,v in state['gates'].items()},'production_migration_allowed':False}
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:f.write('## Global migration state\n\n```json\n'+json.dumps(summary,indent=2)+'\n```\n')
        print(json.dumps(summary),flush=True)
    else: raise OrchestrationRejected('unknown phase')
if __name__=='__main__':main()
