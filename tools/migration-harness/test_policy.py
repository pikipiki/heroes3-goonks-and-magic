import unittest
from dataclasses import replace
from policy import (
    Lot, validate_lots, Effort, Outcome, Evidence, classify, next_effort,
    Ledger, Rates, Limits, Usage, Rejected,
)

S = "a" * 40
H = "b" * 64
A = Lot("A", S, (("utils/one.js", H),), ("utils/one.ts",), ("one-fixture",))
B = Lot("B", S, (("utils/two.js", H),), ("utils/two.ts",), ("two-fixture",))
RATES = Rates(1, 10, 20)  # fictional nanos/token
LIMITS = Limits(100, 100)  # max charge 3000 nanos
USAGE = Usage(20, 10, 10)  # actual 320 nanos


class ManifestTests(unittest.TestCase):
    def test_baseline_and_disjoint(self):
        validate_lots((A, B))
        for bad in [
            replace(B, id="A"),
            replace(B, baseline_sha="c" * 40),
            replace(B, writes=("UTILS/ONE.TS",)),
            replace(B, writes=("utils",)),
            replace(B, writes=("../outside",)),
            replace(B, writes=("utils/../outside",)),
            replace(B, writes=("/outside",)),
            replace(B, input_hashes=(("x", "bad"),)),
            replace(B, tests=()),
            replace(B, dependencies=("unknown",)),
        ]:
            with self.subTest(bad=bad), self.assertRaises(Rejected):
                validate_lots((A, bad))

    def test_cycle(self):
        with self.assertRaises(Rejected):
            validate_lots((replace(A, dependencies=("B",)), replace(B, dependencies=("A",))))


class PolicyTests(unittest.TestCase):
    def test_infrastructure_never_escalates(self):
        for fault in (
            Outcome.POLICY_REJECT, Outcome.TRUNCATED, Outcome.QUOTA,
            Outcome.TIMEOUT, Outcome.NETWORK, Outcome.INVALID_RESPONSE,
            Outcome.BASELINE_FAILURE, Outcome.TOOL_FAILURE, Outcome.UNKNOWN,
            Outcome.PASS,
        ):
            with self.subTest(fault=fault):
                self.assertIsNone(next_effort(((Effort.NONE, fault),)))
                self.assertIsNone(next_effort(((Effort.NONE, Outcome.MODEL_TYPECHECK),
                                               (Effort.LOW, fault))))

    def test_only_verified_semantics_high(self):
        self.assertEqual(next_effort(()), Effort.NONE)
        self.assertEqual(next_effort(((Effort.NONE, Outcome.MODEL_TYPECHECK),)), Effort.LOW)
        self.assertIsNone(next_effort(((Effort.NONE, Outcome.MODEL_TYPECHECK),
                                       (Effort.LOW, Outcome.MODEL_TYPECHECK))))
        history = ((Effort.NONE, Outcome.MODEL_TYPECHECK), (Effort.LOW, Outcome.MODEL_SEMANTIC))
        self.assertEqual(next_effort(history), Effort.HIGH)
        self.assertIsNone(next_effort(history + ((Effort.HIGH, Outcome.MODEL_SEMANTIC),)))

    def test_classification_precedence(self):
        e = Evidence("stop", baseline_passed=True, policy_passed=True,
                     typecheck_passed=False)
        self.assertEqual(classify(e), Outcome.MODEL_TYPECHECK)
        self.assertEqual(classify(replace(e, finish_reason="length")), Outcome.TRUNCATED)
        self.assertEqual(classify(replace(e, provider_error=Outcome.QUOTA)), Outcome.QUOTA)
        self.assertEqual(classify(replace(e, policy_passed=False)), Outcome.POLICY_REJECT)
        self.assertEqual(classify(replace(e, baseline_passed=False)), Outcome.BASELINE_FAILURE)
        self.assertEqual(classify(replace(e, typecheck_passed=True)), Outcome.TOOL_FAILURE)
        self.assertEqual(classify(replace(e, typecheck_passed=True, semantic_passed=False)),
                         Outcome.MODEL_SEMANTIC)
        self.assertEqual(classify(replace(e, typecheck_passed=True, semantic_passed=True)),
                         Outcome.PASS)


class BudgetTests(unittest.TestCase):
    def test_default_tracks_eight_concurrent_sends_without_a_spend_cap(self):
        lots = tuple(replace(A, id=str(index), writes=(f"utils/{index}.ts",))
                     for index in range(9))
        ledger = Ledger(lots)
        pending = [ledger.reserve(str(index), LIMITS, RATES) for index in range(8)]
        with self.assertRaisesRegex(Rejected, "concurrency limit"):
            ledger.reserve("8", LIMITS, RATES)
        ledger.settle(pending[0].id, Outcome.PASS, USAGE)
        ledger.reserve("8", LIMITS, RATES)
        self.assertEqual(ledger.snapshot()["spent_nano_usd"]["0"], 320)

    def test_reserve_and_settle(self):
        ledger = Ledger((A, B), 5000, 4000)
        a = ledger.reserve("A", LIMITS, RATES)
        self.assertEqual(a.amount, 3000)
        with self.assertRaises(Rejected):
            ledger.reserve("B", LIMITS, RATES)  # global cap with reservation
        self.assertEqual(ledger.settle(a.id, Outcome.PASS, USAGE), 320)
        self.assertEqual(ledger.snapshot()["spent_nano_usd"]["A"], 320)
        ledger.reserve("B", LIMITS, RATES)
        with self.assertRaises(Rejected):
            ledger.settle(a.id, Outcome.PASS, USAGE)  # no double settlement

    def test_per_lot_cap(self):
        ledger = Ledger((A,), 8000, 3000)
        a = ledger.reserve("A", LIMITS, RATES)
        ledger.settle(a.id, Outcome.MODEL_TYPECHECK, USAGE)
        with self.assertRaises(Rejected):
            ledger.reserve("A", LIMITS, RATES)

    def test_one_call_per_lot_and_cap(self):
        lots = tuple(replace(A, id=str(i), writes=(f"utils/{i}.ts",)) for i in range(5))
        ledger = Ledger(lots, 20_000, 5000, 4)
        ledger.reserve("0", LIMITS, RATES)
        with self.assertRaises(Rejected):
            ledger.reserve("0", LIMITS, RATES)
        for i in ("1", "2", "3"):
            ledger.reserve(i, LIMITS, RATES)
        with self.assertRaises(Rejected):
            ledger.reserve("4", LIMITS, RATES)

    def test_no_retry_after_rejection_or_truncation(self):
        for result in (Outcome.POLICY_REJECT, Outcome.TRUNCATED, Outcome.TOOL_FAILURE):
            ledger = Ledger((A, B), 8000, 5000)
            a = ledger.reserve("A", LIMITS, RATES)
            ledger.settle(a.id, result, USAGE)
            with self.assertRaises(Rejected):
                ledger.reserve("A", LIMITS, RATES)
            ledger.reserve("B", LIMITS, RATES)

    def test_unknown_usage_fail_closed(self):
        for usage in (None, Usage(90, 90, 10), Usage(0, 10, 101)):
            ledger = Ledger((A, B), 8000, 5000)
            a = ledger.reserve("A", LIMITS, RATES)
            with self.assertRaises(Rejected):
                ledger.settle(a.id, Outcome.PASS, usage)
            self.assertTrue(ledger.halted)
            self.assertEqual(ledger.snapshot()["reserved_nano_usd"], 3000)
            with self.assertRaises(Rejected):
                ledger.reserve("B", LIMITS, RATES)

    def test_quota_stops_batch(self):
        ledger = Ledger((A, B), 8000, 5000)
        a = ledger.reserve("A", LIMITS, RATES)
        ledger.settle(a.id, Outcome.QUOTA, USAGE)
        self.assertTrue(ledger.halted)
        with self.assertRaises(Rejected):
            ledger.reserve("B", LIMITS, RATES)

    def test_dag_order(self):
        ledger = Ledger((replace(A, dependencies=("B",)), B), 8000, 5000)
        with self.assertRaises(Rejected):
            ledger.reserve("A", LIMITS, RATES)
        b = ledger.reserve("B", LIMITS, RATES)
        ledger.settle(b.id, Outcome.PASS, USAGE)
        self.assertEqual(ledger.reserve("A", LIMITS, RATES).effort, Effort.NONE)


if __name__ == "__main__":
    unittest.main()
