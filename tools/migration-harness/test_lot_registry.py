from dataclasses import replace
from hashlib import sha256
import unittest

from policy import Lot, Rejected
from lot_registry import (CheckoutEvidence, CoverageEvidence, PlannedLot,
                          build_plan, verify_ready)

BASE = 'a' * 40
H = 'b' * 64
REPORT = b'{"synthetic":true}'
REPORT_SHA = sha256(REPORT).hexdigest()


def item(ident='a', source='src/a.mjs', write='tests/a.test.mjs', deps=()):
    return PlannedLot(Lot(ident, BASE, ((source, H),), (write,), ('test',), deps), (source,))


class RegistryTests(unittest.TestCase):
    def setUp(self):
        self.item = item()
        self.plan = build_plan((self.item,), 2)
        self.checkout = CheckoutEvidence(BASE, True, (('src/a.mjs', H),))
        self.coverage = CoverageEvidence(BASE, REPORT_SHA, (('src/a.mjs', H),))

    def ready(self, checkout=None, coverage=None, report=REPORT, plan=None):
        return verify_ready(plan or self.plan, checkout or self.checkout, coverage or self.coverage, report)

    def test_canonical_and_bounded(self):
        items = tuple(item(str(i), f'src/{i}.mjs', f'tests/{i}.test.mjs') for i in range(5))
        one = build_plan(items, 2)
        two = build_plan(tuple(reversed(items)), 2)
        self.assertEqual(one, two)
        self.assertEqual(one.digest, two.digest)
        self.assertEqual(one.waves, (('0', '1'), ('2', '3'), ('4',)))
        for bad in (0, 5, True, 2.0):
            with self.assertRaises(Rejected):
                build_plan(items, bad)

    def test_dependencies(self):
        a, b = item('a'), item('b', 'src/b.mjs', 'tests/b.test.mjs', ('a',))
        self.assertEqual(build_plan((b, a), 4).waves, (('a',), ('b',)))

    def test_collision_and_casefold(self):
        for path in ('tests/a.test.mjs', 'TESTS/A.TEST.MJS', 'tests/a.test.mjs/child', 'tests'):
            with self.assertRaises(Rejected):
                build_plan((self.item, item('b', 'src/b.mjs', path)))
        with self.assertRaises(Rejected):
            build_plan((item('a', write='tests/caf\u00e9.test.mjs'),
                        item('b', source='src/b.mjs', write='tests/cafe\u0301.test.mjs')))

    def test_no_read_write_overlap_or_unknown_coverage_target(self):
        with self.assertRaises(Rejected):
            build_plan((self.item, item('b', 'tests/a.test.mjs', 'tests/b.test.mjs')))
        with self.assertRaises(Rejected):
            build_plan((replace(self.item, coverage_targets=('src/unknown.mjs',)),))

    def test_ready_binds_evidence(self):
        ready = self.ready()
        self.assertEqual(ready.plan_digest, self.plan.digest)
        self.assertEqual(ready.report_sha256, REPORT_SHA)
        self.assertEqual(ready.baseline_sha, BASE)

    def test_stale_or_incomplete_checkout(self):
        for evidence in (replace(self.checkout, baseline_sha='d' * 40),
                         replace(self.checkout, complete=False),
                         replace(self.checkout, complete=1),
                         replace(self.checkout, file_hashes=()),
                         replace(self.checkout, file_hashes=(('src/a.mjs', 'e' * 64),))):
            with self.assertRaises(Rejected):
                self.ready(checkout=evidence)

    def test_existing_candidate_or_ancestor_collision(self):
        for path in ('tests/a.test.mjs', 'TESTS/A.TEST.MJS', 'tests', 'tests/a.test.mjs/child'):
            with self.assertRaises(Rejected):
                self.ready(checkout=replace(self.checkout, file_hashes=self.checkout.file_hashes + ((path, H),)))

    def test_stale_coverage_and_report(self):
        for evidence in (replace(self.coverage, baseline_sha='d' * 40),
                         replace(self.coverage, report_sha256='e' * 64),
                         replace(self.coverage, source_hashes=()),
                         replace(self.coverage, source_hashes=(('src/a.mjs', 'e' * 64),))):
            with self.assertRaises(Rejected):
                self.ready(coverage=evidence)
        with self.assertRaises(Rejected):
            self.ready(report=b'invalid')

    def test_tampered_waves(self):
        with self.assertRaises(Rejected):
            self.ready(plan=replace(self.plan, waves=(('unknown',),)))


if __name__ == '__main__':
    unittest.main()
