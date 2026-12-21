"""Single-attempt dry-run coordinator. Never executes or writes candidate code."""
from __future__ import annotations

from dataclasses import asdict, dataclass, replace
from threading import Lock
from typing import Mapping

from durable import DurableLedger, fingerprint
from policy import Evidence, Limits, Lot, Outcome, Rates, Rejected, Reservation, Usage, classify
from transport import Candidate, FixtureTransport, decode, prepare


@dataclass(frozen=True)
class Pending:
    lot: Lot
    reservation: Reservation
    request_digest: str
    candidate: Candidate
    usage: Usage


@dataclass(frozen=True)
class Validation:
    """Must be supplied by trusted validator; evidence is not self-authenticating."""
    lot_id: str
    baseline_sha: str
    reservation_id: int
    candidate_digest: str
    evidence: Evidence


class Controller:
    def __init__(self, lots: tuple[Lot, ...], journal: DurableLedger, transport: FixtureTransport):
        if type(transport) is not FixtureTransport:
            raise Rejected('only synthetic fixture transport is enabled')
        if fingerprint([asdict(lot) for lot in lots]) != journal.manifest_digest:
            raise Rejected('controller manifest differs from journal')
        self._lots = {lot.id: lot for lot in lots}
        self._journal = journal
        self._transport = transport
        self._pending: dict[int, Pending] = {}
        self._mutex = Lock()

    def attempt(self, lot_id: str, model: str, instruction: str, inputs: Mapping[str, bytes],
                limits: Limits, rates: Rates) -> Pending | None:
        if lot_id not in self._lots:
            raise Rejected('unknown lot')
        lot = self._lots[lot_id]
        r = self._journal.reserve(lot_id, limits, rates)
        try:
            request = prepare(lot, r, model, instruction, inputs)
        except Exception:
            self._journal.settle(r.id, Outcome.POLICY_REJECT, Usage(0, 0, 0))
            raise
        try:
            # Exactly one dispatch, no retry loop, even if response decoding fails.
            result = decode(self._transport.send(request), request, lot)
        except Exception as exc:
            # Cannot prove billing: leave reservation held, stop new dispatches.
            try:
                self._journal.settle(r.id, Outcome.INVALID_RESPONSE, None)
            except Rejected:
                pass
            raise Rejected('dispatch or response failed; reconcile usage') from exc
        if result.finish == 'length':
            self._journal.settle(r.id, Outcome.TRUNCATED, result.usage)
            return None
        if result.candidate is None:  # defensive check; decode contract rejects this
            self._journal.settle(r.id, Outcome.UNKNOWN, None)
            raise Rejected('no candidate')
        pending = Pending(lot, r, request.digest, result.candidate, result.usage)
        with self._mutex:
            self._pending[r.id] = pending
        return pending

    def finish(self, pending: Pending, validation: Validation) -> tuple[Outcome, int]:
        with self._mutex:
            if self._pending.get(pending.reservation.id) is not pending:
                raise Rejected('unknown or already settled candidate')
            if (validation.lot_id != pending.lot.id
                    or validation.baseline_sha != pending.lot.baseline_sha
                    or validation.reservation_id != pending.reservation.id
                    or validation.candidate_digest != pending.candidate.digest):
                raise Rejected('validation evidence is not bound to candidate')
            outcome = classify(replace(validation.evidence, finish_reason='stop'))
            cost = self._journal.settle(pending.reservation.id, outcome, pending.usage)
            del self._pending[pending.reservation.id]
            return outcome, cost
