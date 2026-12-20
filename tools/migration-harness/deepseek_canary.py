"""One-shot synthetic canary planning; no credentials, no live authorization yet."""
from __future__ import annotations
from dataclasses import dataclass
import hashlib

from deepseek_protocol import MODEL, MODEL_REVISION, PEAK_RATES, WireRequest, prepare_wire
from policy import Effort, Limits, Lot, Rejected, Reservation, positive
from transport import prepare

# 1 Mi-token planning allowance for a nominal 1M context. Not a provider
# guarantee on billed rejected input; the activation gate remains closed.
CANARY_INPUT_ALLOWANCE = 1_048_576
CANARY_OUTPUT = 128
CANARY_LIMITS = Limits(CANARY_INPUT_ALLOWANCE, CANARY_OUTPUT)
CANARY_AMOUNT = CANARY_INPUT_ALLOWANCE * PEAK_RATES.input_miss + CANARY_OUTPUT * PEAK_RATES.output
_RAW = b'export function increment(n) { return n + 1; }'
_CANARY = Lot('synthetic-canary', '0' * 40,
              (('increment.js', hashlib.sha256(_RAW).hexdigest()),),
              ('increment.ts',), ('synthetic-canary-contract',))


def plan_canary(reservation: Reservation) -> WireRequest:
    """Fixed synthetic input only; no user-supplied prompt, files or endpoint."""
    if (type(reservation) is not Reservation or reservation.lot_id != _CANARY.id
            or reservation.effort is not Effort.NONE or reservation.limits != CANARY_LIMITS
            or reservation.rates != PEAK_RATES or reservation.amount != CANARY_AMOUNT
            or not positive(reservation.id)):
        raise Rejected('invalid fixed canary reservation')
    return prepare_wire(prepare(_CANARY, reservation, MODEL,
                                'Add explicit number parameter and return types; preserve behavior.',
                                {'increment.js': _RAW}))


@dataclass(frozen=True)
class CanaryApproval:
    """Proposed caller envelope; does NOT establish authority without verification."""
    wire_digest: str
    model_revision: str
    reservation_id: int
    cap_nano_usd: int
    explicit_live_approval: bool
    approval_reference: str
    provider_bound_reference: str
    isolated_budget_reference: str


def require_canary_authorization(wire: WireRequest, approval: CanaryApproval | None) -> None:
    expected = plan_canary(wire.request.reservation)
    if wire != expected or type(approval) is not CanaryApproval:
        raise Rejected('fixed canary or explicit approval required')
    if (approval.explicit_live_approval is not True or approval.wire_digest != wire.digest
            or approval.model_revision != MODEL_REVISION
            or type(approval.reservation_id) is not int
            or approval.reservation_id != wire.request.reservation.id
            or not positive(approval.cap_nano_usd) or approval.cap_nano_usd < CANARY_AMOUNT
            or not all(type(ref) is str and 0 < len(ref.strip()) <= 256 for ref in
                       (approval.approval_reference, approval.provider_bound_reference,
                        approval.isolated_budget_reference))):
        raise Rejected('canary approval/envelope binding or cap mismatch')
    # References aren't proof. A trusted verifier and durable external budget
    # authority have not been implemented. Never interpret caller strings as
    # authorization, read a secret, or send a request.
    raise Rejected('live canary disabled: provider billing bound and one-shot budget authority unverified')
