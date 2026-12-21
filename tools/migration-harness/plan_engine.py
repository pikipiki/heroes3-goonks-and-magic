"""Data-driven, fail-closed scheduling of an arbitrary phased QA plan.

This engine deliberately does not execute commands from a manifest or trust model
output as evidence. Trusted adapters supply revision-bound verifier results.
"""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path


class PlanRejected(ValueError):
    pass


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def validate(profile):
    if not isinstance(profile, dict) or profile.get('version') != 1 or not isinstance(profile.get('tasks'), list):
        raise PlanRejected('invalid profile')
    tasks = {}
    for task in profile['tasks']:
        if not isinstance(task, dict) or set(task) != {'id', 'needs', 'adapter', 'resource'}:
            raise PlanRejected('invalid task schema')
        ident = task['id']
        if (not isinstance(ident, str) or not re.fullmatch(r'[A-Za-z0-9_-]+', ident) or ident in tasks
                or not isinstance(task['needs'], list) or not all(isinstance(n, str) for n in task['needs'])
                or len(set(task['needs'])) != len(task['needs'])
                or not isinstance(task['adapter'], str) or not re.fullmatch(r'[a-z][a-z0-9_-]*', task['adapter'])
                or not isinstance(task['resource'], str) or not task['resource']):
            raise PlanRejected('invalid task fields')
        tasks[ident] = task
    if not tasks or any(set(t['needs']) - tasks.keys() for t in tasks.values()):
        raise PlanRejected('unknown dependency or empty plan')
    todo = set(tasks)
    while todo:
        ready = {i for i in todo if not (set(tasks[i]['needs']) & todo)}
        if not ready:
            raise PlanRejected('dependency cycle')
        todo -= ready
    return tasks


def schedule(profile, revision, evidence, *, adapters=(), max_workers=4):
    """Schedule only implemented adapters; evidence is from a trusted verifier.

    Inputs must be authenticated outside this pure planner. A prior revision or
    profile is never promoted, nor is a success without a qualified dependency.
    Resource labels prevent parallel writers to the same declared resource.
    """
    tasks = validate(profile)
    if not isinstance(revision, str) or not re.fullmatch(r'[0-9a-f]{40}', revision):
        raise PlanRejected('invalid revision')
    if type(max_workers) is not int or not 1 <= max_workers <= 4 or not isinstance(evidence, dict) or set(evidence) - tasks.keys():
        raise PlanRejected('invalid evidence or concurrency')
    profile_hash = digest(profile)
    verified = set()
    failed = set()
    candidates = set()
    for ident, proof in evidence.items():
        if not isinstance(proof, dict) or set(proof) != {'revision', 'profile', 'status', 'proof_sha256'}:
            raise PlanRejected('invalid proof schema')
        if (proof['revision'] != revision or proof['profile'] != profile_hash):
            continue
        if not isinstance(proof['proof_sha256'], str) or not re.fullmatch(r'[0-9a-f]{64}', proof['proof_sha256']):
            raise PlanRejected('invalid proof hash')
        if proof['status'] == 'qualified':
            candidates.add(ident)
        elif proof['status'] == 'failed':
            failed.add(ident)
        else:
            raise PlanRejected('invalid evidence status')
    while True:
        additions = {i for i in candidates - verified if set(tasks[i]['needs']) <= verified}
        if not additions:
            break
        verified |= additions
    ready, deferred, blocked, resources = [], [], {}, set()
    for ident, task in tasks.items():
        if ident in verified:
            continue
        if ident in failed:
            blocked[ident] = 'failed_requires_diagnosis'
        elif set(task['needs']) - verified:
            blocked[ident] = 'prerequisite_not_qualified'
        elif task['adapter'] not in adapters:
            blocked[ident] = 'trusted_adapter_unavailable'
        elif len(ready) == max_workers or task['resource'] in resources:
            deferred.append(ident)
        else:
            ready.append(ident)
            resources.add(task['resource'])
    state = {'revision': revision, 'profile': profile_hash, 'qualified': sorted(verified),
             'ready': ready, 'deferred': deferred, 'blocked': blocked,
             'complete': len(verified) == len(tasks)}
    return {**state, 'fingerprint': digest(state)}


def next_cycle(state, previous_fingerprint=None, *, cycle=1, max_cycles=30):
    if type(cycle) is not int or type(max_cycles) is not int or not 1 <= cycle <= max_cycles <= 100:
        raise PlanRejected('invalid cycle limit')
    if state['complete']:
        return 'complete'
    if not state['ready']:
        return 'blocked'
    if state['fingerprint'] == previous_fingerprint:
        return 'no_progress'
    if cycle == max_cycles:
        return 'cycle_limit'
    return 'continue'


def run_cycles(profile, revision, evidence, *, adapters, checkpoint, max_workers=4, max_cycles=30):
    """Run independent trusted adapters in bounded waves; checkpoint each wave.

    Adapters must be idempotent read-only verifiers or manage their own durable
    execution claims. No arbitrary subprocess, merge, or paid call is provided.
    The caller owns authentication, persistence and cross-run locking.
    """
    from concurrent.futures import ThreadPoolExecutor

    tasks = validate(profile)
    evidence = dict(evidence)
    previous = None
    for cycle in range(1, max_cycles + 1):
        state = schedule(profile, revision, evidence, adapters=adapters, max_workers=max_workers)
        decision = next_cycle(state, previous, cycle=cycle, max_cycles=max_cycles)
        checkpoint({'cycle': cycle, 'state': state, 'evidence': dict(evidence), 'decision': decision})
        if decision != 'continue':
            return state, decision
        previous = state['fingerprint']
        # One distinct resource per wave. Failures propagate rather than being
        # silently retried; the caller must reconcile interrupted claims.
        with ThreadPoolExecutor(max_workers=max_workers) as pool:
            futures = {i: pool.submit(adapters[tasks[i]['adapter']], tasks[i], revision, digest(profile))
                       for i in state['ready']}
            for i, future in futures.items():
                evidence[i] = future.result()
                schedule(profile, revision, evidence, adapters=adapters, max_workers=max_workers)
                checkpoint({'cycle': cycle, 'state': state, 'evidence': dict(evidence), 'decision': 'wave_in_progress'})
    raise AssertionError('unreachable cycle exit')


def main():
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('profile', type=Path)
    parser.add_argument('revision')
    parser.add_argument('--evidence', type=Path)
    parser.add_argument('--previous-fingerprint')
    parser.add_argument('--cycle', type=int, default=1)
    args = parser.parse_args()
    profile = json.loads(args.profile.read_text())
    evidence = json.loads(args.evidence.read_text()) if args.evidence else {}
    # CLI is a read-only planning interface. Only an authenticated runner may
    # declare implemented adapters and submit verifier results for execution.
    state = schedule(profile, args.revision, evidence)
    print(json.dumps({**state, 'decision': next_cycle(state, args.previous_fingerprint, cycle=args.cycle)}, indent=2))


if __name__ == '__main__':
    main()
