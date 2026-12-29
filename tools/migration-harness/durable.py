"""Crash-conservative event journal for one trusted local controller (POSIX)."""
from __future__ import annotations

from dataclasses import asdict
import fcntl
import hashlib
import json
from pathlib import Path
import sqlite3
from threading import Lock

from policy import Ledger, Limits, Lot, Outcome, Rates, Rejected, Reservation, Usage


def canonical(value) -> bytes:
    return json.dumps(value, ensure_ascii=True, sort_keys=True,
                      separators=(',', ':'), allow_nan=False).encode('ascii')


def fingerprint(value) -> str:
    return hashlib.sha256(canonical(value)).hexdigest()


class DurableLedger:
    """One controller owns a local journal; workers share this instance only.

    Never remove/recreate the journal to recover an unknown charge. A new
    independent runner must use a separate manifest and journal.
    """
    def __init__(self, path: Path, lots: tuple[Lot, ...], batch_cap: int | None = None,
                 lot_cap: int | None = None, max_parallel: int = 8, *, create: bool = False):
        self._ledger = Ledger(lots, batch_cap, lot_cap, max_parallel)
        self.manifest_digest = fingerprint([asdict(lot) for lot in lots])
        self._mutex = Lock()
        self._broken = False
        self._halted = False
        self._closed = False
        config = fingerprint({'v': 1, 'lots': [asdict(lot) for lot in lots],
                              'batch_cap': batch_cap, 'lot_cap': lot_cap,
                              'max_parallel': max_parallel})
        # Caller must supply a trusted, private directory. No symlink defence
        # against a hostile process with write access to this directory.
        self._lock_file = path.with_suffix(path.suffix + '.lock').open('a+b')
        self._db = None
        try:
            fcntl.flock(self._lock_file.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
            if path.exists() == create:
                raise Rejected('journal already exists or resume journal missing')
            mode = 'rwc' if create else 'rw'
            self._db = sqlite3.connect(path.resolve().as_uri() + '?mode=' + mode,
                                       uri=True, check_same_thread=False)
            self._db.execute('PRAGMA synchronous=FULL')
            if create:
                with self._db:
                    self._db.execute('CREATE TABLE config (digest TEXT NOT NULL)')
                    self._db.execute('CREATE TABLE events (seq INTEGER PRIMARY KEY, payload BLOB NOT NULL)')
                    self._db.execute('INSERT INTO config VALUES (?)', (config,))
            if self._db.execute('SELECT digest FROM config').fetchall() != [(config,)]:
                raise Rejected('journal configuration mismatch')
            for (raw,) in self._db.execute('SELECT payload FROM events ORDER BY seq'):
                self._replay(json.loads(raw))
            if self._ledger.snapshot()['pending']:
                self._halted = True
                self._append({'kind': 'halt', 'reason': 'unresolved_restart'})
        except BaseException:
            if self._db is not None:
                self._db.close()
            self._lock_file.close()
            raise

    def _replay(self, event: dict):
        kind = event['kind']
        if kind == 'reserve':
            if self._halted:
                raise Rejected('reserve after halt')
            r = self._ledger.reserve(event['lot'], Limits(**event['limits']),
                                     Rates(**event['rates']))
            if r.id != event['id'] or r.effort.value != event['effort'] or r.amount != event['amount']:
                raise Rejected('reservation replay mismatch')
        elif kind == 'settle':
            self._ledger.settle(event['id'], Outcome(event['outcome']), Usage(**event['usage']))
        elif kind == 'halt':
            self._halted = True
        else:
            raise Rejected('unknown journal event')

    def _append(self, event: dict):
        try:
            with self._db:
                self._db.execute('INSERT INTO events(payload) VALUES (?)', (canonical(event),))
        except BaseException:
            self._broken = True
            raise

    def _check(self):
        if self._closed or self._broken:
            raise Rejected('controller unavailable; do not dispatch')

    def reserve(self, lot_id: str, limits: Limits, rates: Rates) -> Reservation:
        with self._mutex:
            self._check()
            if self._halted:
                raise Rejected('journal halted; billing reconciliation required')
            r = self._ledger.reserve(lot_id, limits, rates)
            self._append({'kind': 'reserve', 'lot': lot_id, 'id': r.id,
                          'effort': r.effort.value, 'amount': r.amount,
                          'limits': asdict(limits), 'rates': asdict(rates)})
            return r  # durable commit precedes caller dispatch

    def settle(self, reservation_id: int, outcome: Outcome, usage: Usage | None) -> int:
        with self._mutex:
            self._check()
            # In-memory failure must never allow new calls; pending charge
            # remains reserved on restart. A settled id cannot be reused.
            if not isinstance(outcome, Outcome):
                raise Rejected('invalid outcome')
            try:
                cost = self._ledger.settle(reservation_id, outcome, usage)
            except Rejected:
                self._halted = True
                self._append({'kind': 'halt', 'reason': 'invalid_settlement'})
                raise
            self._append({'kind': 'settle', 'id': reservation_id,
                          'outcome': outcome.value, 'usage': asdict(usage)})
            return cost

    def snapshot(self) -> dict:
        with self._mutex:
            self._check()
            result = self._ledger.snapshot()
            result['halted'] = self._halted or result['halted']
            return result

    def close(self):
        with self._mutex:
            if not self._closed:
                self._closed = True
                try:
                    self._db.close()
                finally:
                    self._lock_file.close()

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()
