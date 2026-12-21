"""Deterministic semantic qualification + isolated-promotion policy for generic QA.
No arbitrary model output, command, source mutation, or paid retry is accepted.
"""
import hashlib
import json
from pathlib import Path
import re


class SemanticRejected(ValueError):
    pass


def digest(path):
    if not path.is_file() or path.is_symlink():
        raise SemanticRejected('expected regular file')
    return hashlib.sha256(path.read_bytes()).hexdigest()


def repair_route(outcome, *, remaining_claims, known_recipe=False, attempt=0):
    if type(remaining_claims) is not int or remaining_claims < 0 or attempt not in (0, 1):
        raise SemanticRejected('invalid authorization state')
    if outcome == 'pass':
        return 'qualify_exact_artifact'
    if outcome in ('policy', 'baseline', 'infrastructure', 'unknown', 'truncated'):
        return 'blocked_no_paid_retry'
    if outcome in ('typecheck', 'semantic'):
        if known_recipe and attempt == 0:
            return 'apply_reviewed_recipe_once'
        if remaining_claims and attempt == 0:
            return 'queue_new_pinned_plan_high' if outcome == 'semantic' else 'queue_new_pinned_plan_low'
        return 'blocked_no_paid_retry'
    raise SemanticRejected('unknown outcome')


def manifest_files(root, manifest):
    if not re.fullmatch(r'[0-9a-f]{40}', manifest.get('base', '')):
        raise SemanticRejected('invalid base')
    lots = manifest.get('lots')
    if type(lots) is not list or not lots:
        raise SemanticRejected('empty lot plan')
    tests, sources = {}, {}
    for lot in lots:
        for path, target in ((lot['test'], tests), (lot['source'], sources)):
            if not re.fullmatch(r'tests/quality/[a-zA-Z0-9._-]+\.mjs', path):
                raise SemanticRejected('invalid path')
            value = lot['test_sha256'] if target is tests else lot['source_sha256']
            if (not re.fullmatch(r'[a-f0-9]{64}', value) or digest(root/path) != value
                    or (path in target and (target is tests or target[path] != value))):
                raise SemanticRejected('candidate/source drift or overlap')
            target[path] = value
        if not lot['test'].endswith('-qualified.test.mjs') or not lot['source'].endswith('.mjs'):
            raise SemanticRejected('wrong output scope')
        if type(lot['test_count']) is not int or lot['test_count'] <= 0:
            raise SemanticRejected('missing oracle count')
    if set(tests) & set(sources):
        raise SemanticRejected('source modification forbidden')
    return tests, sources


def exact_suffix(path, expected):
    return isinstance(path, str) and (path == expected or path.endswith('/' + expected))


def prove(root, manifest, report, native, run_sha):
    if not re.fullmatch(r'[a-f0-9]{40}', run_sha):
        raise SemanticRejected('invalid revision')
    tests, sources = manifest_files(root, manifest)
    expected = {lot['test']: lot['test_count'] for lot in manifest['lots']}
    total = sum(expected.values())
    if (report.get('success') is not True or report.get('numTotalTests') != total
            or report.get('numPassedTests') != total or report.get('numFailedTests') != 0
            or report.get('numPendingTests') != 0 or report.get('numTodoTests') != 0):
        raise SemanticRejected('functional oracle incomplete or failed')
    observed = {}
    for row in report.get('testResults', []):
        matches = [p for p in expected if exact_suffix(row.get('name'), p)]
        assertions = row.get('assertionResults', [])
        if (len(matches) != 1 or matches[0] in observed or row.get('status') != 'passed'
                or len(assertions) != expected[matches[0]]
                or any(a.get('status') != 'passed' for a in assertions)):
            raise SemanticRejected('unexpected or incomplete test suite')
        observed[matches[0]] = len(assertions)
    if observed != expected:
        raise SemanticRejected('oracle test set differs')
    if set(native) != set(sources):
        raise SemanticRejected('coverage source set differs')
    for file, metrics in native.items():
        for k in ('lines', 'statements', 'functions', 'branches'):
            item = metrics.get(k, {})
            if (type(item.get('total')) is not int or type(item.get('covered')) is not int
                    or not 0 < item['covered'] <= item['total']):
                raise SemanticRejected('empty or invalid native coverage')
    return {'version': 1, 'state': 'qualified_tests_only', 'base': manifest['base'], 'run_sha': run_sha,
            'tests': tests, 'sources': sources, 'oracle_count': total, 'coverage': native,
            'production_gate_passed': False}


def validate_promotion(root, manifest, proof, run_sha, branch):
    tests, sources = manifest_files(root, manifest)
    if (branch != manifest.get('promotion_branch') or not re.fullmatch(r'quality/qualified-semantic-[a-zA-Z0-9-]+', branch)
            or proof.get('state') != 'qualified_tests_only' or proof.get('run_sha') != run_sha
            or proof.get('base') != manifest['base'] or proof.get('tests') != tests or proof.get('sources') != sources
            or proof.get('oracle_count') != sum(x['test_count'] for x in manifest['lots'])
            or proof.get('production_gate_passed') is not False):
        raise SemanticRejected('promotion outside exact qualified scope')
    return tuple(sorted(tests))
