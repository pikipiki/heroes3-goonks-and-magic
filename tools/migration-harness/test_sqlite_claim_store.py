from dataclasses import replace
import json
from multiprocessing import get_context
import os
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
import unittest

from one_shot_claim import ClaimIntent, ClaimRecord, ClaimRejected
from sqlite_claim_store import SQLiteClaimStore, initialize_claim_store


NAMESPACE = "synthetic-budget-fixture"


def fixture_record(nonce="nonce1"):
    intent = ClaimIntent(nonce, "account1", "project1", "a" * 64, "model-v1", "policy-v1",
                         100, 10, 6, 300, 1200, 42000, "run1", 1, 100, 200)
    return ClaimRecord(intent, intent.digest, 150)


def _constant_clock():
    return 150


def _claim_worker(path, barrier, output):
    try:
        barrier.wait(timeout=10)
        output.put(SQLiteClaimStore(path, NAMESPACE, _constant_clock).claim_once(fixture_record()))
    except BaseException as ex:
        output.put(type(ex).__name__)


def _crash_worker(path, commit):
    if commit:
        if SQLiteClaimStore(path, NAMESPACE, _constant_clock).claim_once(fixture_record()):
            os._exit(7)  # Simulated kill/lost answer after COMMIT.
        os._exit(9)
    else:
        def crash_before_commit():
            crash_before_commit.calls += 1
            if crash_before_commit.calls == 2:
                os._exit(8)  # INSERT happened, COMMIT did not.
            return 150
        crash_before_commit.calls = 0
        SQLiteClaimStore(path, NAMESPACE, crash_before_commit).claim_once(fixture_record())
        os._exit(9)


class SQLiteClaimStoreTests(unittest.TestCase):
    def setUp(self):
        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name) / "claims.sqlite"
        initialize_claim_store(self.path, NAMESPACE)

    def store(self, clock=_constant_clock):
        return SQLiteClaimStore(self.path, NAMESPACE, clock)

    def rows(self):
        with sqlite3.connect(self.path) as conn:
            return conn.execute("SELECT * FROM claims").fetchall()

    def test_committed_row_preserved_and_bound(self):
        record = fixture_record()
        self.assertIs(self.store().claim_once(record), True)
        self.assertEqual(len(self.rows()), 1)
        nonce, digest, claimed_at, intent_json = self.rows()[0]
        self.assertEqual((nonce, digest, claimed_at), ("nonce1", record.intent_sha256, 150))
        self.assertEqual(json.loads(intent_json)["cap_nano_usd"], 42000)
        self.assertIs(self.store().claim_once(record), False)
        self.assertEqual(len(self.rows()), 1)

    def test_conflicting_nonce_is_never_replaced(self):
        record = fixture_record()
        self.store().claim_once(record)
        conflicting = replace(record.intent, wire_sha256="b" * 64)
        self.assertIs(self.store().claim_once(ClaimRecord(conflicting, conflicting.digest, 150)), False)
        self.assertEqual(self.rows()[0][1], record.intent_sha256)

    def test_second_distinct_nonce_is_separate(self):
        self.assertIs(self.store().claim_once(fixture_record()), True)
        self.assertIs(self.store().claim_once(fixture_record("nonce2")), True)
        self.assertEqual(len(self.rows()), 2)  # explicitly not an aggregate ledger

    def test_four_independent_processes_and_replay(self):
        ctx = get_context("spawn")
        barrier = ctx.Barrier(4)
        output = ctx.Queue()
        workers = [ctx.Process(target=_claim_worker, args=(self.path, barrier, output)) for _ in range(4)]
        try:
            for p in workers:
                p.start()
            for p in workers:
                p.join(15)
                self.assertEqual(p.exitcode, 0)
            result = [output.get(timeout=3) for _ in workers]
            self.assertCountEqual(result, [True, False, False, False])
            self.assertEqual(len(self.rows()), 1)
            self.assertIs(self.store().claim_once(fixture_record()), False)
        finally:
            for p in workers:
                if p.pid is not None and p.is_alive():
                    p.terminate(); p.join()
            output.close(); output.join_thread()

    def test_crash_after_commit_replay_denied(self):
        p = get_context("spawn").Process(target=_crash_worker, args=(self.path, True))
        p.start(); p.join(10)
        try:
            self.assertEqual(p.exitcode, 7)
        finally:
            if p.is_alive():
                p.terminate(); p.join()
        self.assertEqual(len(self.rows()), 1)
        self.assertIs(self.store().claim_once(fixture_record()), False)

    def test_crash_before_commit_rolls_back_without_claim(self):
        p = get_context("spawn").Process(target=_crash_worker, args=(self.path, False))
        p.start(); p.join(10)
        try:
            self.assertEqual(p.exitcode, 8)
        finally:
            if p.is_alive():
                p.terminate(); p.join()
        # Only storage semantics: the authority must still deny retry of any
        # ambiguous attempt. The test deliberately does not reclaim this nonce.
        self.assertEqual(self.rows(), [])

    def test_expiry_after_insert_rolls_back(self):
        times = iter((150, 200))
        with self.assertRaisesRegex(ClaimRejected, "expired before commit"):
            self.store(lambda: next(times)).claim_once(fixture_record())
        self.assertEqual(self.rows(), [])

    def test_bad_clock_record_or_digest(self):
        for now in (True, 149, 200):
            with self.subTest(now=now), self.assertRaises(ClaimRejected):
                self.store(lambda: now).claim_once(fixture_record())
        for record in (replace(fixture_record(), intent_sha256="c" * 64),
                       replace(fixture_record(), claimed_at=True)):
            with self.assertRaises(ClaimRejected):
                self.store().claim_once(record)
        self.assertEqual(self.rows(), [])

    def test_missing_database_does_not_create(self):
        missing = self.path.with_name("missing.sqlite")
        with self.assertRaises(ClaimRejected):
            SQLiteClaimStore(missing, NAMESPACE, _constant_clock).claim_once(fixture_record())
        self.assertFalse(missing.exists())

    def test_reinitialization_denied_and_data_preserved(self):
        self.store().claim_once(fixture_record())
        with self.assertRaises(ClaimRejected):
            initialize_claim_store(self.path, NAMESPACE)
        self.assertEqual(len(self.rows()), 1)

    def test_unknown_namespace_or_modified_schema_denied(self):
        with self.assertRaises(ClaimRejected):
            SQLiteClaimStore(self.path, "different", _constant_clock).claim_once(fixture_record())
        with sqlite3.connect(self.path) as conn:
            conn.execute("DROP TRIGGER claims_no_delete")
        with self.assertRaises(ClaimRejected):
            self.store().claim_once(fixture_record())
        self.assertEqual(self.rows(), [])

    def test_added_trigger_denied(self):
        with sqlite3.connect(self.path) as conn:
            conn.execute("CREATE TRIGGER unwanted BEFORE INSERT ON claims BEGIN SELECT RAISE(IGNORE); END")
        with self.assertRaises(ClaimRejected):
            self.store().claim_once(fixture_record())
        self.assertEqual(self.rows(), [])

    def test_update_delete_guard(self):
        self.store().claim_once(fixture_record())
        with sqlite3.connect(self.path) as conn:
            for sql in ("DELETE FROM claims", "UPDATE claims SET claimed_at=151"):
                with self.assertRaises(sqlite3.IntegrityError):
                    conn.execute(sql)
        self.assertEqual(self.rows()[0][2], 150)

    def test_unavailable_db_is_denied(self):
        self.path.write_bytes(b"not a sqlite database")
        with self.assertRaises(ClaimRejected):
            self.store().claim_once(fixture_record())


if __name__ == "__main__":
    unittest.main()
