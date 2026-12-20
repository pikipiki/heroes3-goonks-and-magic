"""Pure new-file-only lot planning and readiness; not dispatch authority.

Reuses the existing policy.Lot and its manifest constraints. The orchestrator
supplies authenticated checkout and coverage observations; this module neither
reads the repo nor starts workers, changes files or contacts an API.
"""
from __future__ import annotations

from dataclasses import asdict, dataclass, replace
from hashlib import sha256
import json
import re
import unicodedata

from policy import Lot, Rejected, valid_path, validate_lots

MAX_WORKERS = 4


def _digest(value: object, lengths: tuple[int, ...] = (64,)) -> bool:
    return type(value) is str and len(value) in lengths and re.fullmatch(r"[a-f0-9]+", value) is not None


def _path(value: object) -> bool:
    return type(value) is str and valid_path(value) and all(p.casefold() != '.git' for p in value.split('/'))


def _normalized(path: str) -> str:
    return unicodedata.normalize('NFC', path).casefold()


def _overlaps(a: str, b: str) -> bool:
    return a == b or a.startswith(b + '/') or b.startswith(a + '/')


def _hash_pairs(pairs: tuple[tuple[str, str], ...]) -> dict[str, str]:
    if type(pairs) is not tuple:
        raise Rejected('hash pairs must be an immutable tuple')
    result: dict[str, str] = {}
    normalized: set[str] = set()
    for pair in pairs:
        if type(pair) is not tuple or len(pair) != 2:
            raise Rejected('invalid hash pair')
        path, digest = pair
        if not _path(path) or not _digest(digest) or _normalized(path) in normalized:
            raise Rejected('invalid or ambiguous hashed path')
        normalized.add(_normalized(path))
        result[path] = digest
    return result


def _json_digest(value: object) -> str:
    raw = json.dumps(value, ensure_ascii=True, sort_keys=True, separators=(',', ':'), allow_nan=False).encode('ascii')
    return sha256(raw).hexdigest()


@dataclass(frozen=True)
class PlannedLot:
    lot: Lot
    coverage_targets: tuple[str, ...]


@dataclass(frozen=True)
class Plan:
    baseline_sha: str
    workers: int
    lots: tuple[PlannedLot, ...]
    waves: tuple[tuple[str, ...], ...]

    @property
    def digest(self) -> str:
        return _json_digest(asdict(self))


@dataclass(frozen=True)
class CheckoutEvidence:
    """Trusted observer's complete immutable file inventory, including untracked files.

    Hashes are SHA-256 of exact file bytes; directories are not entries and all
    non-directory entries (including symlinks) must appear. Symlink ancestors are
    therefore blocked for writes. The observer separately excludes symlink input
    reads; this module cannot authenticate either claim from a caller's strings.
    """
    baseline_sha: str
    complete: bool
    file_hashes: tuple[tuple[str, str], ...]


@dataclass(frozen=True)
class CoverageEvidence:
    """Trusted observer's real report and source provenance, not model assertions."""
    baseline_sha: str
    report_sha256: str
    source_hashes: tuple[tuple[str, str], ...]


@dataclass(frozen=True)
class ReadyPlan:
    plan_digest: str
    baseline_sha: str
    report_sha256: str
    checkout_digest: str


def build_plan(items: tuple[PlannedLot, ...], workers: int = 4) -> Plan:
    """Canonical offline draft. No coverage report is needed for planning."""
    if type(workers) is not int or not 1 <= workers <= MAX_WORKERS:
        raise Rejected('worker count outside policy')
    if type(items) is not tuple or not items:
        raise Rejected('empty or mutable plan')
    canonical: list[PlannedLot] = []
    normalized_writes: list[str] = []
    for item in items:
        if type(item) is not PlannedLot or type(item.lot) is not Lot:
            raise Rejected('invalid lot')
        lot = item.lot
        if type(lot.id) is not str or not _digest(lot.baseline_sha, (40, 64)):
            raise Rejected('invalid lot identity or base')
        inputs = _hash_pairs(lot.input_hashes)
        targets = item.coverage_targets
        if (type(targets) is not tuple or not targets
                or any(not _path(p) or p not in inputs for p in targets)
                or len(set(targets)) != len(targets)):
            raise Rejected('coverage targets must be unique hashed inputs')
        for attribute in (lot.writes, lot.tests, lot.dependencies):
            if type(attribute) is not tuple or not all(type(v) is str for v in attribute):
                raise Rejected('lot collections must be immutable strings')
        for path in lot.writes:
            if not _path(path):
                raise Rejected('invalid write path')
            normalized = _normalized(path)
            if any(_overlaps(normalized, w) for w in normalized_writes):
                raise Rejected('unicode/case/path write overlap')
            normalized_writes.append(normalized)
        canonical.append(PlannedLot(replace(lot,
            input_hashes=tuple(sorted(lot.input_hashes)),
            writes=tuple(sorted(lot.writes)), tests=tuple(sorted(lot.tests)),
            dependencies=tuple(sorted(lot.dependencies))), tuple(sorted(targets))))
    canonical.sort(key=lambda i: i.lot.id)
    lots = tuple(i.lot for i in canonical)
    validate_lots(lots)
    for lot in lots:
        if any(_overlaps(_normalized(p), w) for p, _ in lot.input_hashes for w in normalized_writes):
            raise Rejected('read/write overlap in new-file-only plan')
    done: set[str] = set()
    waves: list[tuple[str, ...]] = []
    while len(done) < len(lots):
        wave = tuple(lot.id for lot in lots
                     if lot.id not in done and set(lot.dependencies) <= done)[:workers]
        if not wave:  # defensive; validated DAG
            raise Rejected('no ready wave')
        waves.append(wave)
        done.update(wave)
    return Plan(lots[0].baseline_sha, workers, tuple(canonical), tuple(waves))


def verify_ready(plan: Plan, checkout: CheckoutEvidence, coverage: CoverageEvidence,
                 report: bytes) -> ReadyPlan:
    """Fail closed until evidence is present, bound and unchanged.

    Does not parse coverage format or prove thresholds, nor authorize generation;
    use independently validated source mapping and report metadata, then existing
    budget/transport gates. Revalidate immediately before dispatch.
    """
    if type(plan) is not Plan or plan != build_plan(plan.lots, plan.workers):
        raise Rejected('invalid or non-canonical plan')
    if (type(checkout) is not CheckoutEvidence or checkout.complete is not True
            or checkout.baseline_sha != plan.baseline_sha):
        raise Rejected('incomplete checkout or stale base')
    if (type(coverage) is not CoverageEvidence or coverage.baseline_sha != plan.baseline_sha
            or not _digest(coverage.report_sha256) or type(report) is not bytes or not report
            or sha256(report).hexdigest() != coverage.report_sha256):
        raise Rejected('missing, corrupt or stale coverage evidence')
    existing = _hash_pairs(checkout.file_hashes)
    coverage_hashes = _hash_pairs(coverage.source_hashes)
    normalized_existing = tuple(_normalized(path) for path in existing)
    for item in plan.lots:
        for path, digest in item.lot.input_hashes:
            if existing.get(path) != digest:
                raise Rejected('missing or changed lot input')
        for path in item.coverage_targets:
            if coverage_hashes.get(path) != existing[path]:
                raise Rejected('missing or stale coverage source')
        for path in item.lot.writes:
            if any(_overlaps(_normalized(path), other) for other in normalized_existing):
                raise Rejected('candidate already exists or path collides')
    return ReadyPlan(plan.digest, plan.baseline_sha, coverage.report_sha256,
                     _json_digest(sorted(existing.items())))
