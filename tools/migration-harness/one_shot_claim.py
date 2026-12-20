"""Synthetic one-shot claim contract. No credentials, dispatch, or live authorization."""
from __future__ import annotations

from dataclasses import asdict, dataclass
import hashlib
import json
import re
from threading import Lock
from typing import Callable, Protocol


class ClaimRejected(ValueError):
    """No synthetic claim receipt was granted; never retry the same approval."""


def _identifier(value: object) -> bool:
    return type(value) is str and re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}", value) is not None


def _positive(value: object) -> bool:
    return type(value) is int and 0 < value <= 2**63 - 1


def _nonnegative(value: object) -> bool:
    return type(value) is int and 0 <= value <= 2**63 - 1


def _digest(value: object) -> bool:
    return type(value) is str and re.fullmatch(r"[a-f0-9]{64}", value) is not None


@dataclass(frozen=True)
class ClaimIntent:
    approval_nonce: str
    account: str
    project: str
    wire_sha256: str
    model_revision: str
    policy_revision: str
    input_limit: int
    output_limit: int
    input_hit_rate: int  # nanodollars/token
    input_miss_rate: int
    output_rate: int
    cap_nano_usd: int
    run_id: str
    run_attempt: int
    not_before: int  # integer epoch seconds
    expires_at: int

    def validate(self) -> None:
        if not all(_identifier(v) for v in (
            self.approval_nonce, self.account, self.project, self.model_revision,
            self.policy_revision, self.run_id,
        )) or not _digest(self.wire_sha256):
            raise ClaimRejected("invalid claim identity")
        if not all(_positive(v) for v in (
            self.input_limit, self.output_limit, self.input_miss_rate, self.output_rate,
            self.cap_nano_usd, self.run_attempt, self.not_before, self.expires_at,
        )) or not _nonnegative(self.input_hit_rate):
            raise ClaimRejected("invalid claim bounds")
        if self.input_hit_rate > self.input_miss_rate or self.not_before >= self.expires_at:
            raise ClaimRejected("invalid claim rate or time policy")
        if self.reserved_nano_usd > self.cap_nano_usd:
            raise ClaimRejected("nominal reserve exceeds approved envelope")

    @property
    def reserved_nano_usd(self) -> int:
        """Nominal arithmetic only, not a provider-guaranteed maximum."""
        return self.input_limit * self.input_miss_rate + self.output_limit * self.output_rate

    @property
    def digest(self) -> str:
        self.validate()
        raw = json.dumps(asdict(self), ensure_ascii=True, sort_keys=True,
                         separators=(",", ":"), allow_nan=False).encode("ascii")
        return hashlib.sha256(raw).hexdigest()


@dataclass(frozen=True)
class ClaimRecord:
    """Immutable synthetic record. Approval nonce unique across the store namespace."""
    intent: ClaimIntent
    intent_sha256: str
    claimed_at: int


@dataclass(frozen=True)
class SyntheticReceipt:
    """Test evidence only, explicitly NOT a dispatch token."""
    approval_nonce: str
    intent_sha256: str
    reserved_nano_usd: int


class ApprovalSource(Protocol):
    def lookup(self, nonce: str) -> ClaimIntent | None:
        """Trusted source of already issued immutable approvals."""
        ...


class AtomicClaimStore(Protocol):
    def claim_once(self, record: ClaimRecord) -> bool:
        """Insert exactly once by nonce; True only for a newly committed record.

        Production requires a globally shared, durable, non-deletable, append-only,
        authenticated authority. No implementation is supplied by this module.
        False means already consumed; exceptions are ambiguous, never permission.
        """
        ...


class SyntheticClaimCoordinator:
    """Exercise claim contract without providing production authorization."""

    def __init__(self, approvals: ApprovalSource, store: AtomicClaimStore,
                 clock: Callable[[], int], *, account: str, project: str,
                 model_revision: str, policy_revision: str, run_id: str,
                 run_attempt: int):
        if not all(_identifier(v) for v in (account, project, model_revision,
                                              policy_revision, run_id)) or not _positive(run_attempt):
            raise ClaimRejected("invalid synthetic coordinator context")
        self._approvals = approvals
        self._store = store
        self._clock = clock
        self._context = (account, project, model_revision, policy_revision, run_id, run_attempt)
        self._attempted: set[str] = set()
        self._mutex = Lock()

    def claim(self, intent: ClaimIntent) -> SyntheticReceipt:
        if type(intent) is not ClaimIntent:
            raise ClaimRejected("invalid intent type")
        intent.validate()
        if (intent.account, intent.project, intent.model_revision, intent.policy_revision,
                intent.run_id, intent.run_attempt) != self._context:
            raise ClaimRejected("intent differs from coordinator context")
        with self._mutex:
            if intent.approval_nonce in self._attempted:
                raise ClaimRejected("approval already attempted; no retry")
            self._attempted.add(intent.approval_nonce)
        try:
            now = self._clock()
            approved = self._approvals.lookup(intent.approval_nonce)
        except Exception:
            raise ClaimRejected("approval verification unavailable") from None
        if not _positive(now) or not intent.not_before <= now < intent.expires_at:
            raise ClaimRejected("approval is not currently valid")
        if type(approved) is not ClaimIntent:
            raise ClaimRejected("approval absent or invalid")
        approved.validate()
        if approved != intent:
            raise ClaimRejected("intent differs from trusted approval")
        record = ClaimRecord(intent, intent.digest, now)
        try:
            inserted = self._store.claim_once(record)
        except Exception:
            # Successful insertion may be followed by a lost response. Fail closed,
            # retain local attempted mark; never check/reclaim to get permission.
            raise ClaimRejected("claim store failure; outcome unknown; no retry") from None
        if inserted is not True:
            raise ClaimRejected("claim not newly committed; no retry")
        return SyntheticReceipt(intent.approval_nonce, intent.digest, intent.reserved_nano_usd)
