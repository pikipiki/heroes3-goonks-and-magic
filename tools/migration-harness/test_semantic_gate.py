import hashlib
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from semantic_gate import SemanticRejected, prove, repair_route, validate_promotion


class SemanticTests(TestCase):
    def test_routing(self):
        self.assertEqual(repair_route('semantic', remaining_claims=0, known_recipe=True), 'apply_reviewed_recipe_once')
        self.assertEqual(repair_route('semantic', remaining_claims=1), 'queue_new_pinned_plan_high')
        self.assertEqual(repair_route('typecheck', remaining_claims=1), 'queue_new_pinned_plan_low')
        for outcome in ('policy', 'baseline', 'infrastructure', 'unknown', 'truncated'):
            self.assertEqual(repair_route(outcome, remaining_claims=12, known_recipe=True), 'blocked_no_paid_retry')
        self.assertEqual(repair_route('semantic', remaining_claims=0), 'blocked_no_paid_retry')
        self.assertEqual(repair_route('semantic', remaining_claims=12, known_recipe=True, attempt=1), 'blocked_no_paid_retry')

    def test_proof_and_scope(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp); (root/'tests/quality').mkdir(parents=True)
            test, source = 'tests/quality/sample-qualified.test.mjs', 'tests/quality/sample.mjs'
            for path in (test, source): (root/path).write_text(path)
            sha = lambda p: hashlib.sha256((root/p).read_bytes()).hexdigest()
            branch = 'quality/qualified-semantic-example'; revision = 'a'*40
            manifest = {'base': 'b'*40, 'promotion_branch': branch, 'lots': [{'test': test, 'test_sha256': sha(test),
                        'source': source, 'source_sha256': sha(source), 'test_count': 1}]}
            report = {'success': True, 'numTotalTests': 1, 'numPassedTests': 1, 'numFailedTests': 0,
                      'numPendingTests': 0, 'numTodoTests': 0, 'testResults': [{'name': '/tmp/'+test,
                      'status': 'passed', 'assertionResults': [{'status': 'passed'}]}]}
            native = {source: {k: {'total': 4, 'covered': 1} for k in ('lines','statements','functions','branches')}}
            proof = prove(root, manifest, report, native, revision)
            self.assertEqual(validate_promotion(root, manifest, proof, revision, branch), (test,))
            self.assertFalse(proof['production_gate_passed'])
            with self.assertRaises(SemanticRejected): validate_promotion(root, manifest, proof, revision, 'main')
            with self.assertRaises(SemanticRejected): prove(root, manifest, {**report, 'numPendingTests': 1}, native, revision)
            with self.assertRaises(SemanticRejected): prove(root, manifest, report, {}, revision)
            with self.assertRaises(SemanticRejected): prove(root, manifest, {**report,'testResults': []}, native, revision)
            (root/test).write_text('tampered')
            with self.assertRaises(SemanticRejected): validate_promotion(root, manifest, proof, revision, branch)
