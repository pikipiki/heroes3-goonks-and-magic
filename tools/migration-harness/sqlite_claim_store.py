"""Synthetic, local persistent AtomicClaimStore; no production authorization.

Every caller must use the same intact trusted SQLite database, on storage with
SQLite-safe locks and durable writes. A separate authority must verify approvals
and prevent retries when a caller cannot know whether a claim committed.
"""
from __future__ import annotations

from dataclasses import asdict
import json
import os
from pathlib import Path
import sqlite3
import time
from typing import Callable

from one_shot_claim import ClaimIntent, ClaimRecord, ClaimRejected


_SCHEMA_VERSION = 1
_SCHEMA = {
    "claim_metadata": "CREATE TABLE claim_metadata (singleton INTEGER PRIMARY KEY CHECK(singleton = 1), namespace TEXT NOT NULL)",
    "claims": "CREATE TABLE claims (approval_nonce TEXT PRIMARY KEY NOT NULL, intent_sha256 TEXT NOT NULL, claimed_at INTEGER NOT NULL, intent_json TEXT NOT NULL)",
    "claims_no_update": "CREATE TRIGGER claims_no_update BEFORE UPDATE ON claims BEGIN SELECT RAISE(ABORT, 'claims are immutable'); END",
    "claims_no_delete": "CREATE TRIGGER claims_no_delete BEFORE DELETE ON claims BEGIN SELECT RAISE(ABORT, 'claims are immutable'); END",
}


def _namespace_ok(namespace: object) -> bool:
    return type(namespace) is str and 0 < len(namespace) <= 128 and all(
        c.isascii() and (c.isalnum() or c in "_.-") for c in namespace
    )


def _validate_path(path: Path) -> Path:
    # This is not a defence against a malicious storage administrator. The
    # trusted parent directory and file must be protected independently.
    if path.is_symlink() or not path.is_file():
        raise ClaimRejected("existing trusted claim database required")
    return path.resolve(strict=True)


def _connect(path: Path) -> sqlite3.Connection:
    uri = _validate_path(path).as_uri() + "?mode=rw"
    conn = sqlite3.connect(uri, uri=True, timeout=1.0, isolation_level=None)
    try:
        conn.execute("PRAGMA synchronous=FULL")
        if conn.execute("PRAGMA synchronous").fetchone() != (2,):
            raise ClaimRejected("durable database settings unavailable")
        return conn
    except BaseException:
        conn.close()
        raise


def initialize_claim_store(path: Path, namespace: str) -> None:
    """Explicit, one-time provisioning only. Never call on normal claim paths.

    If creation fails midway the partial file is left in place and unusable.
    Recovery is an administrator decision; automatic replacement could enable
    replay of previously consumed approvals.
    """
    if not _namespace_ok(namespace):
        raise ClaimRejected("invalid claim store namespace")
    path = Path(path)
    try:
        fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        os.close(fd)
        conn = _connect(path)
        try:
            conn.execute("PRAGMA journal_mode=DELETE")
            conn.execute("BEGIN IMMEDIATE")
            for sql in _SCHEMA.values():
                conn.execute(sql)
            conn.execute("INSERT INTO claim_metadata VALUES (1, ?)", (namespace,))
            conn.execute(f"PRAGMA user_version={_SCHEMA_VERSION}")
            conn.execute("COMMIT")
        finally:
            conn.close()
    except (OSError, sqlite3.Error):
        raise ClaimRejected("claim store initialization failed") from None


class SQLiteClaimStore:
    """Atomic one-shot claim store for local process/restart qualification only."""

    def __init__(self, path: Path, namespace: str,
                 clock: Callable[[], int] = lambda: int(time.time())):
        if not _namespace_ok(namespace):
            raise ClaimRejected("invalid claim store namespace")
        self._path = Path(path)
        self._namespace = namespace
        self._clock = clock

    def _check_schema(self, conn: sqlite3.Connection) -> None:
        if conn.execute("PRAGMA user_version").fetchone() != (_SCHEMA_VERSION,):
            raise ClaimRejected("unexpected claim store version")
        found = conn.execute("SELECT name, sql FROM sqlite_master WHERE substr(name, 1, 7) != 'sqlite_'").fetchall()
        if len(found) != len(_SCHEMA) or dict(found) != _SCHEMA:
            raise ClaimRejected("unexpected claim store schema")
        if conn.execute("SELECT singleton, namespace FROM claim_metadata").fetchall() != [(1, self._namespace)]:
            raise ClaimRejected("unexpected claim store namespace")
        if conn.execute("PRAGMA journal_mode").fetchone() != ("delete",):
            raise ClaimRejected("unexpected claim store journal mode")

    def claim_once(self, record: ClaimRecord) -> bool:
        if type(record) is not ClaimRecord or type(record.intent) is not ClaimIntent:
            raise ClaimRejected("invalid claim record")
        record.intent.validate()
        if type(record.intent_sha256) is not str or record.intent_sha256 != record.intent.digest:
            raise ClaimRejected("claim digest mismatch")
        if type(record.claimed_at) is not int or not record.intent.not_before <= record.claimed_at < record.intent.expires_at:
            raise ClaimRejected("invalid record timestamp")
        try:
            conn = _connect(self._path)
            try:
                # Lock before reading schema, clock or claim. Uniqueness is
                # enforced by the DB, not by a check-then-insert outside it.
                conn.execute("BEGIN IMMEDIATE")
                self._check_schema(conn)
                now = self._clock()
                if type(now) is not int or not record.claimed_at <= now < record.intent.expires_at:
                    raise ClaimRejected("claim window expired or clock invalid")
                intent_json = json.dumps(asdict(record.intent), ensure_ascii=True,
                                         sort_keys=True, separators=(",", ":"), allow_nan=False)
                result = conn.execute(
                    "INSERT INTO claims VALUES (?, ?, ?, ?) ON CONFLICT(approval_nonce) DO NOTHING",
                    (record.intent.approval_nonce, record.intent_sha256, record.claimed_at, intent_json),
                ).rowcount
                if result not in (0, 1):
                    raise ClaimRejected("unexpected insertion result")
                # Recheck after insertion while the transaction is held. Time
                # authority is still an external trust assumption; this does
                # not establish an unambiguous production dispatch window.
                end = self._clock()
                if type(end) is not int or not now <= end < record.intent.expires_at:
                    raise ClaimRejected("claim window expired before commit")
                conn.execute("COMMIT")
                return result == 1
            finally:
                # Closing an uncommitted connection rolls back. An ambiguous
                # commit error is never reported as success or retried.
                conn.close()
        except (OSError, sqlite3.Error):
            raise ClaimRejected("claim storage unavailable; outcome unknown") from None
