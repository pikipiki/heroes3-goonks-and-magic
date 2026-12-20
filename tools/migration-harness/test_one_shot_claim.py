from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from threading import Lock
import unittest

from one_shot_claim import ClaimIntent, ClaimRejected, SyntheticClaimCoordinator


class FixtureApprovals:
    def __init__(self, *intents):
        self.approved = {intent.approval_nonce: intent for intent in intents}

    def lookup(self, nonce):
        return self.approved.get(nonce)


class MemoryClaimStore:
    """Thread-safe fixture ONLY; not durable, not a production authority."""
    def __init__(self):
        self.records = {}
        self.lock = Lock()
        self.calls = 0

    def claim_once(self, record):
        with self.lock:
            self.calls += 1
            nonce = record.intent.approval_nonce
            if nonce in self.records:
                return False
            self.records[nonce] = record
            return True


class LostResponseStore(MemoryClaimStore):
    def claim_once(self, record):
        super().claim_once(record)
        raise TimeoutError("fixture sensitive text")


class ClaimTests(unittest.TestCase):
    def setUp(self):
        self.intent = ClaimIntent(
            "nonce1", "account1", "project1", "a" * 64, "model-v1", "policy-v1",
            100, 10, 6, 300, 1200, 42000, "run1", 1, 100, 200,
        )
        self.approvals = FixtureApprovals(self.intent)
        self.store = MemoryClaimStore()

    def coordinator(self, *, store=None, source=None, now=150, **override):
        context = dict(account="account1", project="project1", model_revision="model-v1",
                       policy_revision="policy-v1", run_id="run1", run_attempt=1)
        context.update(override)
        return SyntheticClaimCoordinator(
            self.approvals if source is None else source,
            self.store if store is None else store, lambda: now, **context)

    def test_receipt_is_bound_to_committed_record(self):
        receipt = self.coordinator().claim(self.intent)
        record = self.store.records["nonce1"]
        self.assertEqual(receipt.intent_sha256, self.intent.digest)
        self.assertEqual(record.intent_sha256, self.intent.digest)
        self.assertEqual(receipt.reserved_nano_usd, 42000)
        self.assertEqual(record.claimed_at, 150)

    def test_replay_same_coordinator_no_repeat_store_call(self):
        coordinator = self.coordinator()
        coordinator.claim(self.intent)
        with self.assertRaises(ClaimRejected):
            coordinator.claim(self.intent)
        self.assertEqual(self.store.calls, 1)

    def test_new_coordinator_cannot_reclaim_consumed_nonce(self):
        self.coordinator().claim(self.intent)
        with self.assertRaises(ClaimRejected):
            self.coordinator().claim(self.intent)
        self.assertEqual(len(self.store.records), 1)

    def test_independent_concurrent_coordinators_only_one_wins(self):
        def runner(_):
            try:
                self.coordinator().claim(self.intent)
                return True
            except ClaimRejected:
                return False
        with ThreadPoolExecutor(max_workers=8) as pool:
            self.assertEqual(sum(pool.map(runner, range(16))), 1)
        self.assertEqual(len(self.store.records), 1)

    def test_rerun_wrong_attempt_rejected_before_claim(self):
        with self.assertRaises(ClaimRejected):
            self.coordinator(run_attempt=2).claim(self.intent)
        self.assertEqual(self.store.calls, 0)

    def test_tampered_bindings_rejected_before_claim(self):
        changes = (
            dict(wire_sha256="b" * 64), dict(cap_nano_usd=43000),
            dict(input_hit_rate=7), dict(input_miss_rate=299), dict(output_rate=1199),
            dict(input_limit=99), dict(output_limit=9),
            dict(model_revision="model-v2"), dict(policy_revision="policy-v2"),
            dict(account="account2"), dict(project="project2"),
            dict(run_id="run2"), dict(run_attempt=2), dict(approval_nonce="nonce2"),
            dict(not_before=101), dict(expires_at=201),
        )
        for change in changes:
            with self.subTest(change=change), self.assertRaises(ClaimRejected):
                self.coordinator().claim(replace(self.intent, **change))
        self.assertEqual(self.store.calls, 0)

    def test_invalid_claim_bounds_and_types(self):
        for change in (
            dict(cap_nano_usd=41999), dict(input_limit=True), dict(output_limit=0),
            dict(output_rate=-1), dict(input_hit_rate=301), dict(wire_sha256="A" * 64),
            dict(not_before=200), dict(run_attempt=True), dict(approval_nonce="a/b"),
        ):
            with self.subTest(change=change), self.assertRaises(ClaimRejected):
                self.coordinator().claim(replace(self.intent, **change))
        self.assertEqual(self.store.calls, 0)

    def test_expired_not_yet_valid_or_invalid_clock(self):
        for now in (99, 200, 201, True):
            with self.subTest(now=now), self.assertRaises(ClaimRejected):
                self.coordinator(now=now).claim(self.intent)
        self.assertEqual(self.store.calls, 0)

    def test_missing_approval_denied(self):
        with self.assertRaises(ClaimRejected):
            self.coordinator(source=FixtureApprovals()).claim(self.intent)
        self.assertEqual(self.store.calls, 0)

    def test_lost_store_response_stops_without_retry(self):
        store = LostResponseStore()
        coordinator = self.coordinator(store=store)
        with self.assertRaisesRegex(ClaimRejected, "outcome unknown") as err:
            coordinator.claim(self.intent)
        self.assertNotIn("sensitive text", str(err.exception))
        self.assertEqual(len(store.records), 1)
        with self.assertRaises(ClaimRejected):
            coordinator.claim(self.intent)
        self.assertEqual(store.calls, 1)
        # Another controller, using the same store and successful commit state,
        # observes the consumed nonce even if the original response was lost.
        with self.assertRaises(ClaimRejected):
            self.coordinator(store=store).claim(self.intent)
        self.assertEqual(len(store.records), 1)

    def test_malformed_store_result_is_denied(self):
        class BadStore:
            def claim_once(self, record):
                return 1  # truthy but not the exact success type
        coordinator = self.coordinator(store=BadStore())
        with self.assertRaises(ClaimRejected):
            coordinator.claim(self.intent)
        with self.assertRaises(ClaimRejected):
            coordinator.claim(self.intent)

    def test_nonce_unique_even_if_independently_issued_conflicting_approval(self):
        self.coordinator().claim(self.intent)
        conflicting = replace(self.intent, wire_sha256="b" * 64)
        with self.assertRaises(ClaimRejected):
            self.coordinator(source=FixtureApprovals(conflicting)).claim(conflicting)
        self.assertEqual(len(self.store.records), 1)


if __name__ == "__main__":
    unittest.main()
