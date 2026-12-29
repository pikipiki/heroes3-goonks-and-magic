"""Pure policy kernel; no network, filesystem access, API client or process execution."""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from threading import Lock
import re


class Rejected(ValueError):
    """Invalid or unsafe request; no call should be started."""


def positive(value: int) -> bool:
    return type(value) is int and value > 0


def nonnegative(value: int) -> bool:
    return type(value) is int and value >= 0


def valid_path(path: str) -> bool:
    return (
        isinstance(path, str)
        and bool(path)
        and not path.startswith("/")
        and "\\" not in path
        and not any(ord(ch) < 32 for ch in path)
        and all(part not in ("", ".", "..", ".git") for part in path.split("/"))
    )


@dataclass(frozen=True)
class Lot:
    id: str
    baseline_sha: str
    input_hashes: tuple[tuple[str, str], ...]
    writes: tuple[str, ...]
    tests: tuple[str, ...]
    dependencies: tuple[str, ...] = ()


def validate_lots(lots: tuple[Lot, ...]) -> None:
    seen: dict[str, Lot] = {}
    write_owner: dict[str, str] = {}
    if not lots:
        raise Rejected("empty manifest")
    for lot in lots:
        if not re.fullmatch(r"[A-Za-z0-9_-]+", lot.id) or lot.id in seen:
            raise Rejected("invalid or duplicate lot id")
        if not re.fullmatch(r"(?:[a-f0-9]{40}|[a-f0-9]{64})", lot.baseline_sha):
            raise Rejected("baseline must be a full Git SHA")
        if not lot.input_hashes or not lot.writes or not lot.tests:
            raise Rejected("inputs, write set and test identifiers required")
        inputs: set[str] = set()
        for path, digest in lot.input_hashes:
            if not valid_path(path) or not re.fullmatch(r"[a-f0-9]{64}", digest):
                raise Rejected("invalid input path or SHA-256")
            if path in inputs:
                raise Rejected("duplicate input")
            inputs.add(path)
        if any(not isinstance(test, str) or not test.strip() for test in lot.tests):
            raise Rejected("invalid test identifier")
        for path in lot.writes:
            if not valid_path(path):
                raise Rejected("invalid write path")
            # Casefold conservatively for case-insensitive checkouts.
            normalized = path.casefold()
            for existing in write_owner:
                if (existing == normalized or existing.startswith(normalized + "/")
                        or normalized.startswith(existing + "/")):
                    raise Rejected("overlapping write sets")
            write_owner[normalized] = lot.id
        seen[lot.id] = lot
    if len({lot.baseline_sha for lot in lots}) != 1:
        raise Rejected("a batch must share one immutable baseline")
    for lot in lots:
        if len(set(lot.dependencies)) != len(lot.dependencies):
            raise Rejected("duplicate dependency")
        if any(dep not in seen for dep in lot.dependencies):
            raise Rejected("unknown dependency")
    done: set[str] = set()
    while len(done) != len(seen):
        ready = {lot.id for lot in lots
                 if lot.id not in done and set(lot.dependencies) <= done}
        if not ready:
            raise Rejected("cyclic dependencies")
        done.update(ready)


class Effort(str, Enum):
    NONE = "none"
    LOW = "low"
    HIGH = "high"


class Outcome(str, Enum):
    PASS = "pass"
    MODEL_TYPECHECK = "model_typecheck"
    MODEL_SEMANTIC = "model_semantic"
    POLICY_REJECT = "policy_reject"  # ambiguous/missing allowlist, validator mismatch
    TRUNCATED = "truncated"
    QUOTA = "quota"
    TIMEOUT = "timeout"
    NETWORK = "network"
    INVALID_RESPONSE = "invalid_response"
    BASELINE_FAILURE = "baseline_failure"
    TOOL_FAILURE = "tool_failure"
    UNKNOWN = "unknown"


@dataclass(frozen=True)
class Evidence:
    """Trusted adapter's observations, not assertions from candidate/model text."""
    finish_reason: str | None = None
    provider_error: Outcome | None = None
    baseline_passed: bool | None = None
    policy_passed: bool | None = None
    typecheck_passed: bool | None = None
    semantic_passed: bool | None = None


def classify(evidence: Evidence) -> Outcome:
    """Infrastructure/validation uncertainty always precedes model diagnosis."""
    if evidence.provider_error is not None:
        if evidence.provider_error in (
            Outcome.QUOTA, Outcome.TIMEOUT, Outcome.NETWORK,
            Outcome.INVALID_RESPONSE, Outcome.TOOL_FAILURE,
        ):
            return evidence.provider_error
        return Outcome.UNKNOWN
    if evidence.finish_reason == "length":
        return Outcome.TRUNCATED
    if evidence.finish_reason != "stop":
        return Outcome.INVALID_RESPONSE
    if evidence.baseline_passed is not True:
        return Outcome.BASELINE_FAILURE
    if evidence.policy_passed is not True:
        return Outcome.POLICY_REJECT
    if evidence.typecheck_passed is False:
        return Outcome.MODEL_TYPECHECK
    if evidence.typecheck_passed is not True:
        return Outcome.TOOL_FAILURE
    if evidence.semantic_passed is False:
        return Outcome.MODEL_SEMANTIC
    if evidence.semantic_passed is True:
        return Outcome.PASS
    return Outcome.TOOL_FAILURE


def next_effort(history: tuple[tuple[Effort, Outcome], ...]) -> Effort | None:
    """Only proven model faults can escalate. No retry on infrastructure faults."""
    expected = (Effort.NONE, Effort.LOW, Effort.HIGH)
    if len(history) > len(expected):
        raise Rejected("attempt limit")
    for n, (effort, outcome) in enumerate(history):
        if effort is not expected[n]:
            raise Rejected("invalid effort sequence")
        if outcome not in (Outcome.MODEL_TYPECHECK, Outcome.MODEL_SEMANTIC):
            return None
        # A persistent mechanical type-check failure needs human/policy review,
        # not expensive High. High is reserved for a verified semantic issue.
        if n == 1 and outcome is not Outcome.MODEL_SEMANTIC:
            return None
    return expected[len(history)] if len(history) < len(expected) else None


@dataclass(frozen=True)
class Rates:
    """Integer upper-bound nanodollars/token; output includes reasoning tokens."""
    input_hit: int
    input_miss: int
    output: int

    def __post_init__(self):
        if not all(nonnegative(x) for x in (self.input_hit, self.input_miss, self.output)):
            raise Rejected("rates must be non-negative integer nanodollars")
        if self.input_miss < self.input_hit or not self.input_miss or not self.output:
            raise Rejected("invalid paid-model rates")


@dataclass(frozen=True)
class Limits:
    input: int
    output: int

    def __post_init__(self):
        if not all(positive(x) for x in (self.input, self.output)):
            raise Rejected("positive hard token bounds required")


@dataclass(frozen=True)
class Usage:
    input_hit: int
    input_miss: int
    output: int

    def __post_init__(self):
        if not all(nonnegative(x) for x in (self.input_hit, self.input_miss, self.output)):
            raise Rejected("invalid usage")


@dataclass(frozen=True)
class Reservation:
    id: int
    lot_id: str
    effort: Effort
    amount: int
    limits: Limits
    rates: Rates


class Ledger:
    """One trusted coordinator per batch; workers cannot share this across jobs.

    Units: nanodollars. Reserve before calling, settle on verified provider usage.
    Unknown usage or quota halts the entire batch; never retry implicitly.
    """
    def __init__(self, lots: tuple[Lot, ...], batch_cap: int | None = None,
                 lot_cap: int | None = None, max_parallel: int = 8):
        validate_lots(lots)
        invalid_batch = batch_cap is not None and not positive(batch_cap)
        invalid_lot = lot_cap is not None and not positive(lot_cap)
        inconsistent_caps = batch_cap is not None and lot_cap is not None and lot_cap > batch_cap
        if (invalid_batch or invalid_lot or inconsistent_caps
                or not positive(max_parallel) or max_parallel > 8):
            raise Rejected("invalid budget or concurrency")
        self._lots = {lot.id: lot for lot in lots}
        self._batch_cap = batch_cap
        self._lot_cap = lot_cap
        self._max_parallel = max_parallel
        self._history: dict[str, list[tuple[Effort, Outcome]]] = {lot.id: [] for lot in lots}
        self._spent = {lot.id: 0 for lot in lots}
        self._pending: dict[int, Reservation] = {}
        self._seq = 0
        self._halted = False
        self._lock = Lock()

    @property
    def halted(self) -> bool:
        with self._lock:
            return self._halted

    def reserve(self, lot_id: str, limits: Limits, rates: Rates) -> Reservation:
        with self._lock:
            if self._halted or lot_id not in self._lots:
                raise Rejected("batch halted or unknown lot")
            if len(self._pending) >= self._max_parallel:
                raise Rejected("concurrency limit")
            if any(r.lot_id == lot_id for r in self._pending.values()):
                raise Rejected("lot already reserved")
            for dep in self._lots[lot_id].dependencies:
                # Model pass alone isn't a production gate. This ledger only
                # tracks the independent candidate batch; see README.
                if not self._history[dep] or self._history[dep][-1][1] is not Outcome.PASS:
                    raise Rejected("candidate dependency not validated")
            effort = next_effort(tuple(self._history[lot_id]))
            if effort is None:
                raise Rejected("lot terminal; manual review required for a new batch")
            amount = limits.input * rates.input_miss + limits.output * rates.output
            lot_total = self._spent[lot_id] + amount
            batch_total = sum(self._spent.values()) + sum(r.amount for r in self._pending.values()) + amount
            if ((self._lot_cap is not None and lot_total > self._lot_cap)
                    or (self._batch_cap is not None and batch_total > self._batch_cap)):
                raise Rejected("budget cap")
            self._seq += 1
            r = Reservation(self._seq, lot_id, effort, amount, limits, rates)
            self._pending[r.id] = r
            return r

    def settle(self, reservation_id: int, outcome: Outcome, usage: Usage | None) -> int:
        with self._lock:
            if reservation_id not in self._pending:
                raise Rejected("unknown or settled reservation")
            r = self._pending[reservation_id]
            if not isinstance(outcome, Outcome):
                outcome = Outcome.UNKNOWN
            if (usage is None or not isinstance(usage, Usage)
                    or usage.input_hit + usage.input_miss > r.limits.input
                    or usage.output > r.limits.output):
                # Retain reserved amount: cannot prove billing, no new calls.
                self._halted = True
                raise Rejected("missing/inconsistent usage; reconcile billing")
            actual = (usage.input_hit * r.rates.input_hit +
                      usage.input_miss * r.rates.input_miss +
                      usage.output * r.rates.output)
            self._spent[r.lot_id] += actual
            del self._pending[reservation_id]
            self._history[r.lot_id].append((r.effort, outcome))
            if outcome in (Outcome.QUOTA, Outcome.UNKNOWN):
                self._halted = True
            return actual

    def snapshot(self) -> dict:
        with self._lock:
            return {
                "halted": self._halted,
                "spent_nano_usd": dict(self._spent),
                "reserved_nano_usd": sum(r.amount for r in self._pending.values()),
                "pending": sorted(self._pending),
                "history": {lot: [(e.value, o.value) for e, o in history]
                            for lot, history in self._history.items()},
            }
