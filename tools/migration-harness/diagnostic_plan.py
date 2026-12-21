"""Derive read-only QA lot drafts from exact native coverage artifacts.

The caller authenticates the originating CI workflow and its artifact before
calling this pure function. Drafts are not authority to generate or execute code.
"""
import hashlib,json
from pathlib import PurePosixPath
from plan_engine import digest, PlanRejected


def require(ok,message):
    if not ok: raise PlanRejected(message)


def sha(raw): return hashlib.sha256(raw).hexdigest()


def derive(revision, diagnostic_raw, coverage_raw, summary_raw, *, source_hashes):
    diag=json.loads(diagnostic_raw); coverage=json.loads(coverage_raw); summary=json.loads(summary_raw)
    require(diag['revision']==revision and diag['raw_sha256']==sha(coverage_raw) and diag['summary_sha256']==sha(summary_raw),'diagnostic identity mismatch')
    require(diag['gate_closed'] is False,'unexpected gate claim')
    names={}
    for path in coverage:
        name=PurePosixPath(path).name
        require(name not in names,'ambiguous coverage path')
        names[name]=path
    require(set(names)==set(diag['files'])==set(source_hashes),'coverage scope mismatch')
    drafts=[]
    for name in sorted(names):
        path=names[name]; row=diag['files'][name]; raw=coverage[path]; metrics=summary[path]
        require(row['source_sha256']==source_hashes[name] and row['metrics']==metrics,'source or metric mismatch')
        require(set(metrics)=={'lines','statements','functions','branches'},'unexpected metric schema')
        gaps={}
        for metric,counts in [('statements',list(raw['s'].values())),('functions',list(raw['f'].values())),('branches',[n for values in raw['b'].values() for n in values])]:
            require(all(type(n) is int and n>=0 for n in counts),'invalid native count')
            require(metrics[metric]['total']==len(counts) and metrics[metric]['covered']==sum(n>0 for n in counts),'native count mismatch')
        for metric,value in metrics.items():
            require(type(value['total']) is int and type(value['covered']) is int and 0<=value['covered']<=value['total'],'invalid metric')
            gaps[metric]=value['total']-value['covered']
        branches=[{'id':k,'counts':v,'locations':raw['branchMap'][k]['locations']} for k,v in raw['b'].items() if any(n==0 for n in v)]
        require(branches==row['uncovered_branches'],'branch identity mismatch')
        if not any(gaps.values()):continue
        body={'revision':revision,'purpose':'generic-qa','target':name,'source_sha256':source_hashes[name], 'diagnostic_sha256':sha(diagnostic_raw),'gaps':gaps,'uncovered_branches':branches,'required':['graphify_context','codex_pre_review','budget_claim','deepseek_or_opencode','credential_free_tests','native_coverage','codex_post_review','cumulative_remeasurement'],'dispatch_allowed':False,'browser_impact':'unknown'}
        drafts.append({'id':'qa-'+digest(body)[:20],**body})
    return sorted(drafts,key=lambda d:(sum(d['gaps'].values()),d['target']))
