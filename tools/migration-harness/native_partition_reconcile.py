"""Fail-closed reconciliation of empty instrumentation with separately measured native evidence.

The caller must authenticate the workflow run and artifact origin before invoking this tool.
It never replaces a nonempty measurement, and never claims that a quality gate passed.
"""
from copy import deepcopy
from pathlib import PurePosixPath
import hashlib
import json

METRICS = ('lines', 'statements', 'functions', 'branches')
FIELDS = (('statementMap', 's'), ('fnMap', 'f'), ('branchMap', 'b'))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def positive(value):
    return type(value) is int and value > 0


def unique_path(report, relative):
    p = PurePosixPath(relative)
    require(not p.is_absolute() and '..' not in p.parts and str(p) == relative,
            'invalid relative source path')
    matches = [k for k in report if k == relative or k.endswith('/' + relative)]
    require(len(matches) == 1, 'source path missing or ambiguous')
    return matches[0]


def map_metrics(data):
    for mapping, counters in FIELDS:
        require(isinstance(data.get(mapping), dict) and isinstance(data.get(counters), dict)
                and set(data[mapping]) == set(data[counters]), 'map/counter mismatch')
    require(all(positive(v) for v in data['s'].values()), 'nonpositive statement count')
    require(all(positive(v) for v in data['f'].values()), 'nonpositive function count')
    require(all(isinstance(v, list) and v and all(positive(n) for n in v)
                and len(v) == len(data['branchMap'][k]['locations'])
                for k, v in data['b'].items()), 'invalid or nonpositive branch count')
    lines = {v['start']['line'] for v in data['statementMap'].values()}
    require(all(positive(v) for v in lines), 'invalid statement line')
    totals = (len(lines), len(data['s']), len(data['f']), sum(map(len, data['b'].values())))
    require(totals[0] and totals[1] and totals[3], 'empty executable or branch evidence')
    return {k: {'total': n, 'covered': n, 'skipped': 0, 'pct': 100}
            for k, n in zip(METRICS, totals)}


def reconcile_empty(global_raw, revision, authenticated_run, artifacts, source_hashes):
    """Artifacts contain proof, raw map and summary bytes; source hashes are trusted checkout values."""
    original = json.loads(global_raw)
    require(isinstance(original, dict) and original, 'missing global report')
    require(set(artifacts) == set(source_hashes) and bool(artifacts), 'unexpected evidence corpus')
    output = deepcopy(original)
    audit = {}
    for relative, artifact in artifacts.items():
        proof = artifact['proof']
        require(proof['revision'] == revision and str(proof['run']) == str(authenticated_run)
                and proof['path'] == relative and proof['source_sha256'] == source_hashes[relative]
                and proof['gate_closed'] is False, 'proof provenance or source mismatch')
        raw, summary_raw = artifact['raw'], artifact['summary']
        require(sha(raw) == proof['raw_sha256'] and sha(summary_raw) == proof['summary_sha256'],
                'artifact digest mismatch')
        native, summary = json.loads(raw), json.loads(summary_raw)
        nkey = unique_path(native, relative)
        require(set(native) == {nkey} and set(summary) == {nkey, 'total'}, 'native scope mismatch')
        data = native[nkey]
        require(data['path'] == nkey, 'native data path mismatch')
        computed = map_metrics(data)
        total = dict(summary['total'])
        if 'branchesTrue' in total:
            require(total.pop('branchesTrue') == {'total': 0, 'covered': 0, 'skipped': 0, 'pct': 'Unknown'},
                    'unexpected auxiliary branch metric')
        require(computed == proof['metrics'] == summary[nkey] == total,
                'coverage summary does not match positive native counters')
        oldkey = unique_path(original, relative)
        previous = original[oldkey]
        require(previous.get('path') == oldkey and all(previous.get(k) == {} and previous.get(v) == {}
                                                      for k, v in FIELDS),
                'refusing to replace nonempty or malformed global measurement')
        output[oldkey] = {**deepcopy(data), 'path': oldkey}
        audit[relative] = {'provider': 'native-v8', 'source_sha256': source_hashes[relative],
                           'raw_sha256': sha(raw), 'summary_sha256': sha(summary_raw), 'metrics': computed}
    require(all(output[k] == v for k, v in original.items() if k not in
                {unique_path(original, relative) for relative in artifacts}), 'non-target changed')
    return output, {'version': 1, 'revision': revision, 'authenticated_run': authenticated_run,
                    'original_sha256': sha(global_raw), 'replaced_empty_maps': audit,
                    'gate_closed': False, 'full_gate_recheck_required': True}


def reconcile_missing_config(global_raw, revision, authenticated_run, artifact, source_hashes, *, checkout_root):
    """Append only the explicitly measured missing Vitest configuration.

    This is a same-run native partition, not a way to increase a denominator or
    migrate selected sources silently. The trusted caller authenticates the
    current checkout, verifies both committed source digests, and checks that
    this configuration is a required selected module before invocation.
    """
    relative = 'tests/quality/vitest.config.mjs'
    dependency = 'tests/quality/covered-modules.mjs'
    require(set(source_hashes) == {relative, dependency}, 'unexpected config source scope')
    root = PurePosixPath(checkout_root)
    require(root.is_absolute() and '..' not in root.parts and str(root) == checkout_root, 'invalid trusted checkout root')
    expected = str(root / relative)
    original = json.loads(global_raw)
    require(isinstance(original, dict) and original, 'missing global report')
    matches = [k for k in original if k == relative or k.endswith('/' + relative)]
    require(len(matches) <= 1 and (not matches or matches[0] == expected), 'ambiguous config source identity')
    proof = artifact['proof']
    require(proof.get('source_hashes') == source_hashes and proof.get('path') == relative and proof.get('revision') == revision
            and str(proof.get('run')) == str(authenticated_run) and proof.get('source_sha256') == source_hashes[relative]
            and proof.get('gate_closed') is False, 'config proof identity mismatch')
    raw, summary_raw = artifact['raw'], artifact['summary']
    require(sha(raw) == proof['raw_sha256'] and sha(summary_raw) == proof['summary_sha256'], 'config artifact digest mismatch')
    native, summary = json.loads(raw), json.loads(summary_raw)
    require(set(native) == {expected} and set(summary) == {expected, 'total'}, 'config native scope mismatch')
    data = native[expected]
    require(data['path'] == expected, 'config native path mismatch')
    computed = map_metrics(data)
    total = dict(summary['total'])
    if 'branchesTrue' in total:
        require(total.pop('branchesTrue') == {'total': 0, 'covered': 0, 'skipped': 0, 'pct': 'Unknown'}, 'invalid auxiliary metric')
    require(computed == proof['metrics'] == summary[expected] == total, 'config native metrics differ')
    if matches:
        return reconcile_empty(global_raw, revision, authenticated_run, {relative: artifact}, {relative: source_hashes[relative]})
    output = deepcopy(original)
    output[expected] = deepcopy(data)
    require(set(output) == set(original) | {expected} and all(output[k] == v for k,v in original.items()), 'prior maps changed')
    return output, {'version': 1, 'revision': revision, 'authenticated_run': authenticated_run,
                    'original_sha256': sha(global_raw), 'appended_missing_map': relative, 'source_hashes': source_hashes,
                    'native_sha256': sha(raw), 'native_summary_sha256': sha(summary_raw), 'metrics': computed,
                    'gate_closed': False, 'full_gate_recheck_required': True}
