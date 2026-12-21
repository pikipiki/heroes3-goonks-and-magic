"""Bounded gate orchestration for a pinned, test-only migration candidate.
A green job is never itself a gate proof. No provider dispatch or source mutation.
"""
from __future__ import annotations
from dataclasses import dataclass
import hashlib
import json
from pathlib import Path
import re

GATES = ('G0','G1','G2','G3','G4','G5')
TERMINAL = {'success','failure','cancelled','skipped'}

class OrchestrationRejected(ValueError):
    pass

@dataclass(frozen=True)
class Task:
    id: str
    gate: str
    needs: tuple[str,...] = ()
    model: bool = False
    browser: bool = False
    effort: str = 'none'

# Only these immutable, independently reviewed task families may be scheduled.
TASKS = (
    Task('scope-and-coverage','G1'),
    Task('visual-proof-inventory','G2'),
    Task('lifecycle-proof-inventory','G4'),
    Task('lint-proof-reconciliation','G3'),
    Task('release-proof-reconciliation','G5', ('scope-and-coverage','visual-proof-inventory','lifecycle-proof-inventory','lint-proof-reconciliation')),
    Task('g1-next-reviewed-wave','G1', ('scope-and-coverage',), True, False, 'low'),
    Task('g2-runtime-policy','G2', ('visual-proof-inventory',), True, True, 'high'),
    Task('g4-runtime-policy','G4', ('lifecycle-proof-inventory',), True, True, 'high'),
)


def plan(completed, failed, remaining_claims, *, max_workers=4):
    ids={t.id for t in TASKS}
    if (type(remaining_claims) is not int or remaining_claims < 0 or type(max_workers) is not int
            or not 1<=max_workers<=4 or not set(completed)<=ids or not set(failed)<=ids or set(completed)&set(failed)):
        raise OrchestrationRejected('invalid task state or budget')
    ready=[];blocked={};active=[]
    for t in TASKS:
        if t.id in completed: continue
        if t.id in failed: blocked[t.id]='failed_requires_diagnosis'; continue
        if not set(t.needs)<=set(completed): blocked[t.id]='dependency_pending_or_failed';continue
        if t.model:
            # Even positive balance is not sufficient; each request requires an exact approved lot plan.
            blocked[t.id]='claim_limit_exhausted' if remaining_claims==0 else 'exact_reviewed_lot_plan_required'
            continue
        ready.append(t.id)
    active=ready[:max_workers]
    return {'ready':active,'deferred':ready[max_workers:],'blocked':blocked}


def verify_inventory(report):
    required=('invalidCurrent','absentRegistry','staleRegistry','staleSelection','missingSelection','missingMeasurement','incompleteMeasurement','otherProof','selectedForReview','supplementalSelection')
    if type(report) is not dict or any(type(report.get(x)) is not list for x in required) or type(report.get('ok')) is not bool or report.get('coverageReportChecked') is not True:
        raise OrchestrationRejected('invalid cumulative inventory evidence')
    clean=all(not report[x] for x in ('invalidCurrent','absentRegistry','staleRegistry','staleSelection','selectedForReview'))
    missing=sorted(set(report['missingSelection']))
    if len(missing)!=len(report['missingSelection']) or not all(isinstance(p,str) and re.fullmatch(r'[A-Za-z0-9_./-]+',p) and '..' not in p.split('/') and not p.startswith('/') for p in missing):
        raise OrchestrationRejected('invalid missing selection')
    # Inventory report true is necessary, never sufficient for alternate proof or release.
    return {'registry_clean':clean,'g1_inventory_ok':report['ok'] and clean and not missing and not report['missingMeasurement'] and not report['incompleteMeasurement'],
            'missing_selection':missing,'missing_measurement_count':len(report['missingMeasurement']),
            'incomplete_measurement_count':len(report['incompleteMeasurement']),'alternate_proofs_count':len(report['otherProof'])}


def visual_queue(data):
    if data.get('catalogue_rows')!=len(data.get('rows',[])) or data.get('full_gate')!='open':
        raise OrchestrationRejected('unexpected historical visual evidence')
    rows=data['rows'];ids=[r.get('entry_id') for r in rows]
    if not all(isinstance(x,str) and x for x in ids) or len(set(ids))!=len(ids):raise OrchestrationRejected('visual identifiers invalid')
    # Historical comparisons are not exact-case policy. Every entry remains pending.
    return {'gate':'G2','status':'open','count':len(ids),'targets':[{'id':i,'next':'review_exact_case_state_browser_locale_viewport_then_playwright'} for i in sorted(ids)],'playwright_required':True}


def lifecycle_queue(data):
    ids=[r.get('id') for r in data.get('occurrences',[])]
    if data.get('version')!=1 or not ids or len(set(ids))!=len(ids) or not all(isinstance(x,str) and re.fullmatch(r'[a-f0-9]{64}',x) for x in ids):
        raise OrchestrationRejected('invalid lifecycle occurrence inventory')
    return {'gate':'G4','status':'open','count':len(ids),'targets':[{'id':i,'next':'bind_owner_and_runtime_cleanup_proof'} for i in sorted(ids)],'playwright_required':True}


def reconcile(results, inventory, visual, lifecycle, remaining_claims):
    expected={'plan','control','harness','coverage_diagnostic','isolated_rule_coverage','final_partition_coverage','visual_backlog','lifecycle_backlog','lint_audit'}
    if set(results)!=expected or any(v not in TERMINAL for v in results.values()):raise OrchestrationRejected('unknown job outcomes')
    coverage_jobs=('control','harness','coverage_diagnostic','isolated_rule_coverage','final_partition_coverage')
    passed=lambda *j: all(results[x]=='success' for x in j)
    done=[];failed=[]
    for t,ok in [('scope-and-coverage',passed(*coverage_jobs) and inventory is not None),('visual-proof-inventory',passed('visual_backlog') and visual is not None),('lifecycle-proof-inventory',passed('lifecycle_backlog') and lifecycle is not None),('lint-proof-reconciliation',passed('lint_audit'))]:
        (done if ok else failed).append(t)
    # Release review is read-only and always records blockers, never grants a publication.
    if not failed: done.append('release-proof-reconciliation')
    inv=verify_inventory(inventory) if inventory is not None and passed(*coverage_jobs) else None
    gates={g:{'status':'open'} for g in GATES}
    if inv:gates['G0']={'status':'registry_checked' if inv['registry_clean'] else 'open','evidence': 'current inventory classification; discovery/alternate proof remains separate'};gates['G1']={'status':'open','diagnostic':inv}
    if visual is not None and passed('visual_backlog'):gates['G2']=visual
    if lifecycle is not None and passed('lifecycle_backlog'):gates['G4']=lifecycle
    gates['G3']={'status':'historical_only','reason':'current workflow generic lint does not prove complete exact G3 policy'}
    gates['G5']={'status':'open','reason':'prior exact gates and final publication required; no deploy'}
    return {'version':1,'completed_tasks':done,'failed_tasks':failed,'gates':gates,'next':plan(done,failed,remaining_claims),'remaining_claims':remaining_claims,'production_migration_allowed':False,'automatic_merge':False}


def digest(path): return hashlib.sha256(Path(path).read_bytes()).hexdigest()
