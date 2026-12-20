"""Synthetic shared claim ledger. GitHub CAS transport is injected; no network or dispatch.

A dedicated, externally protected ref and pinned, explicitly provisioned genesis are
mandatory. This limits nominal reservations, not actual provider billing.
"""
from __future__ import annotations

from base64 import b64encode
from dataclasses import asdict, dataclass
import json
import re
import secrets
from threading import Lock
from typing import Callable

from one_shot_claim import ClaimIntent, ClaimRecord, ClaimRejected

LEDGER_PATH = 'shared-budget-v1.json'
MAX_BYTES = 192 * 1024
MAX_CLAIMS = 128
HEAD_QUERY = '''query BudgetHead($owner:String!, $repo:String!, $ref:String!) {
  repository(owner:$owner, name:$repo) {
    nameWithOwner
    ref(qualifiedName:$ref) { name prefix target { __typename ... on Commit { oid } } }
  }
}'''
COMMIT_QUERY = '''query BudgetCommit($owner:String!, $repo:String!, $oid:GitObjectID!, $path:String!) {
  repository(owner:$owner, name:$repo) {
    nameWithOwner
    object(oid:$oid) {
      __typename
      ... on Commit {
        oid
        parents(first:2) { totalCount nodes { oid } }
        file(path:$path) { mode object { __typename ... on Blob { byteSize isBinary isTruncated text } } }
      }
    }
  }
}'''
APPEND_MUTATION = '''mutation BudgetAppend($input:CreateCommitOnBranchInput!) {
  createCommitOnBranch(input:$input) {
    clientMutationId
    commit { oid parents(first:2) { totalCount nodes { oid } } }
    ref { name prefix }
  }
}'''


def _identifier(value: object) -> bool:
    return type(value) is str and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.-]{0,127}', value) is not None


def _oid(value: object) -> bool:
    return type(value) is str and re.fullmatch(r'[0-9a-f]{40}', value) is not None and value != '0'*40


def _positive(value: object) -> bool:
    return type(value) is int and 0 < value <= 2**63 - 1


def _json(value: object) -> bytes:
    return (json.dumps(value, ensure_ascii=True, sort_keys=True, separators=(',', ':'), allow_nan=False) + '\n').encode('ascii')


def _strict_pairs(pairs):
    out = {}
    for key, value in pairs:
        if key in out:
            raise ClaimRejected('duplicate JSON key')
        out[key] = value
    return out


def _read_json(raw: bytes) -> dict:
    if type(raw) is not bytes or not 0 < len(raw) <= MAX_BYTES:
        raise ClaimRejected('invalid ledger size')
    try:
        value = json.loads(raw.decode('ascii'), object_pairs_hook=_strict_pairs)
        if type(value) is not dict or _json(value) != raw:
            raise ClaimRejected('noncanonical ledger bytes')
        return value
    except (UnicodeError, ValueError, TypeError, RecursionError, OverflowError):
        raise ClaimRejected('invalid ledger encoding') from None


@dataclass(frozen=True)
class BudgetPolicy:
    namespace: str
    account: str
    project: str
    policy_revision: str
    cap_nano_usd: int
    max_claims: int = 64

    def validate(self) -> None:
        if (not all(_identifier(x) for x in (self.namespace, self.account, self.project, self.policy_revision))
                or not _positive(self.cap_nano_usd) or type(self.max_claims) is not int
                or not 1 <= self.max_claims <= MAX_CLAIMS):
            raise ClaimRejected('invalid fixed budget policy')


def genesis_payload(policy: BudgetPolicy) -> bytes:
    if type(policy) is not BudgetPolicy:
        raise ClaimRejected('invalid fixed budget policy')
    policy.validate()
    return _json({'version': 1, 'policy': asdict(policy), 'claims': []})


def _claim_to_dict(record: ClaimRecord, policy: BudgetPolicy) -> dict:
    if type(record) is not ClaimRecord or type(record.intent) is not ClaimIntent:
        raise ClaimRejected('invalid claim record')
    i = record.intent
    i.validate()
    if (i.account, i.project, i.policy_revision) != (policy.account, policy.project, policy.policy_revision):
        raise ClaimRejected('claim identity differs from fixed budget')
    if (type(record.intent_sha256) is not str or record.intent_sha256 != i.digest
            or type(record.claimed_at) is not int or not i.not_before <= record.claimed_at < i.expires_at):
        raise ClaimRejected('invalid claim digest or time')
    return {'intent': asdict(i), 'intent_sha256': i.digest, 'claimed_at': record.claimed_at}


def _decode_claim(value: object, policy: BudgetPolicy) -> ClaimRecord:
    try:
        if type(value) is not dict or set(value) != {'intent', 'intent_sha256', 'claimed_at'} or type(value['intent']) is not dict:
            raise ClaimRejected('malformed claim')
        record = ClaimRecord(ClaimIntent(**value['intent']), value['intent_sha256'], value['claimed_at'])
        # Compare canonical bytes, not Python equality (bool == int).
        if _json(_claim_to_dict(record, policy)) != _json(value):
            raise ClaimRejected('noncanonical claim')
        return record
    except (TypeError, KeyError, ValueError):
        raise ClaimRejected('invalid ledger claim') from None


def _decode_snapshot(raw: bytes, policy: BudgetPolicy) -> tuple[ClaimRecord, ...]:
    value = _read_json(raw)
    if (set(value) != {'version', 'policy', 'claims'} or type(value.get('version')) is not int
            or value['version'] != 1 or _json(value['policy']) != _json(asdict(policy))
            or type(value['claims']) is not list or len(value['claims']) > policy.max_claims):
        raise ClaimRejected('ledger configuration mismatch')
    records = tuple(_decode_claim(item, policy) for item in value['claims'])
    nonces = {r.intent.approval_nonce for r in records}
    if len(nonces) != len(records) or sum(r.intent.reserved_nano_usd for r in records) > policy.cap_nano_usd:
        raise ClaimRejected('ledger nonce or budget invariant violated')
    return records


def _snapshot(records: tuple[ClaimRecord, ...], policy: BudgetPolicy) -> bytes:
    raw = _json({'version': 1, 'policy': asdict(policy), 'claims': [_claim_to_dict(r, policy) for r in records]})
    _decode_snapshot(raw, policy)
    return raw


@dataclass(frozen=True)
class BudgetAudit:
    head_oid: str
    cap_nano_usd: int
    reserved_nano_usd: int
    remaining_nano_usd: int
    nonces: tuple[str, ...]
    claim_digests: tuple[str, ...]

    @property
    def claim_count(self) -> int:
        return len(self.nonces)


class GitHubBudgetStore:
    """AtomicClaimStore implementation for qualification only.

    `execute(document, variables)` returns full decoded GraphQL JSON. Caller
    must authenticate and pin the GitHub origin, enforce TLS/limits/no retries,
    prohibit redirects, and use only a trusted credential. This class validates
    the response and sends at most one mutation per nonce per store instance.
    """

    def __init__(self, execute: Callable[[str, dict], dict], *, repository: str,
                 branch: str, genesis_oid: str, policy: BudgetPolicy,
                 clock: Callable[[], int]):
        if (not callable(execute) or not callable(clock) or type(repository) is not str
                or re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+', repository) is None
                or type(branch) is not str or re.fullmatch(r'budget-ledger/[A-Za-z0-9][A-Za-z0-9_-]{0,100}', branch) is None
                or not _oid(genesis_oid) or type(policy) is not BudgetPolicy):
            raise ClaimRejected('invalid trusted ledger configuration')
        policy.validate()
        self._execute = execute
        self._repository = repository
        self._owner, self._repo = repository.split('/')
        self._branch = branch
        self._genesis = genesis_oid
        self._policy = policy
        self._clock = clock
        self._attempted: set[str] = set()
        self._lock = Lock()

    def _call(self, doc: str, variables: dict) -> dict:
        try:
            response = self._execute(doc, variables)
            if type(response) is not dict or 'errors' in response or type(response.get('data')) is not dict:
                raise ClaimRejected('unexpected GraphQL response')
            return response['data']
        except Exception:
            raise ClaimRejected('GraphQL operation failed or outcome unknown; no retry') from None

    def _repository_response(self, doc: str, **extra) -> dict:
        value = self._call(doc, {'owner': self._owner, 'repo': self._repo, **extra}).get('repository')
        if (type(value) is not dict or type(value.get('nameWithOwner')) is not str
                or value['nameWithOwner'].casefold() != self._repository.casefold()):
            raise ClaimRejected('repository identity mismatch')
        return value

    def _valid_ref(self, ref: object) -> None:
        if type(ref) is not dict or ref.get('name') != self._branch or ref.get('prefix') != 'refs/heads/':
            raise ClaimRejected('dedicated ledger ref absent or mismatch')

    def _head(self) -> str:
        ref = self._repository_response(HEAD_QUERY, ref='refs/heads/' + self._branch).get('ref')
        self._valid_ref(ref)
        target = ref.get('target')
        if type(target) is not dict or target.get('__typename') != 'Commit' or not _oid(target.get('oid')):
            raise ClaimRejected('invalid ledger head')
        return target['oid']

    @staticmethod
    def _parents(commit: dict) -> tuple[str, ...]:
        parents = commit.get('parents')
        if (type(parents) is not dict or type(parents.get('totalCount')) is not int
                or type(parents.get('nodes')) is not list or parents['totalCount'] != len(parents['nodes'])
                or len(parents['nodes']) > 1):
            raise ClaimRejected('ledger history must be single-parent')
        nodes = parents['nodes']
        if any(type(node) is not dict or not _oid(node.get('oid')) for node in nodes):
            raise ClaimRejected('invalid ledger parent')
        return tuple(node['oid'] for node in nodes)

    def _commit(self, oid: str) -> tuple[tuple[str, ...], bytes]:
        obj = self._repository_response(COMMIT_QUERY, oid=oid, path=LEDGER_PATH).get('object')
        if type(obj) is not dict or obj.get('__typename') != 'Commit' or obj.get('oid') != oid:
            raise ClaimRejected('ledger commit absent or mismatch')
        parents = self._parents(obj)
        file = obj.get('file')
        if type(file) is not dict or type(file.get('mode')) is not int or file['mode'] != 0o100644:
            raise ClaimRejected('ledger file absent or not a plain file')
        blob = file.get('object')
        if (type(blob) is not dict or blob.get('__typename') != 'Blob' or blob.get('isBinary') is not False
                or blob.get('isTruncated') is not False or type(blob.get('text')) is not str
                or type(blob.get('byteSize')) is not int or not 0 < blob['byteSize'] <= MAX_BYTES):
            raise ClaimRejected('ledger blob missing or incomplete')
        try:
            raw = blob['text'].encode('ascii')
        except UnicodeError:
            raise ClaimRejected('ledger blob encoding invalid') from None
        if len(raw) != blob['byteSize']:
            raise ClaimRejected('ledger blob length mismatch')
        return parents, raw

    def _verified_state(self) -> tuple[str, tuple[ClaimRecord, ...]]:
        head = self._head()
        cursor = head
        parents, raw = self._commit(cursor)
        records = _decode_snapshot(raw, self._policy)
        # Walk the immutable commit chain. Child snapshot must append exactly
        # one record to its parent's literal canonical snapshot. O(n^2) bytes,
        # bounded by max_claims and MAX_BYTES; intentionally fail closed.
        for count in range(len(records), 0, -1):
            if cursor == self._genesis or len(parents) != 1:
                raise ClaimRejected('ledger history does not reach pinned genesis')
            cursor = parents[0]
            parents, raw = self._commit(cursor)
            if raw != _snapshot(records[:count-1], self._policy):
                raise ClaimRejected('ledger history has rewrite or non-append commit')
        if cursor != self._genesis or raw != genesis_payload(self._policy):
            raise ClaimRejected('missing or mismatched pinned genesis')
        return head, records

    def audit(self) -> BudgetAudit:
        head, records = self._verified_state()
        reserved = sum(r.intent.reserved_nano_usd for r in records)
        return BudgetAudit(head, self._policy.cap_nano_usd, reserved, self._policy.cap_nano_usd-reserved,
                           tuple(r.intent.approval_nonce for r in records), tuple(r.intent_sha256 for r in records))

    def _check_time(self, r: ClaimRecord) -> int:
        now = self._clock()
        if not _positive(now) or not r.claimed_at <= now < r.intent.expires_at:
            raise ClaimRejected('claim window expired or clock invalid')
        return now

    def claim_once(self, record: ClaimRecord) -> bool:
        _claim_to_dict(record, self._policy)
        nonce = record.intent.approval_nonce
        with self._lock:
            if nonce in self._attempted:
                raise ClaimRejected('claim already attempted; no retry')
            self._attempted.add(nonce)
        self._check_time(record)
        head, records = self._verified_state()
        if (nonce in {r.intent.approval_nonce for r in records}
                or len(records) >= self._policy.max_claims
                or sum(r.intent.reserved_nano_usd for r in records) + record.intent.reserved_nano_usd > self._policy.cap_nano_usd):
            return False
        raw = _snapshot(records + (record,), self._policy)
        self._check_time(record)
        mutation_id = secrets.token_hex(32)
        result = self._call(APPEND_MUTATION, {'input': {
            'branch': {'repositoryNameWithOwner': self._repository, 'branchName': self._branch},
            'expectedHeadOid': head,
            'clientMutationId': mutation_id,
            'message': {'headline': 'Reserve synthetic shared budget'},
            'fileChanges': {'additions': [{'path': LEDGER_PATH, 'contents': b64encode(raw).decode('ascii')}]},
        }}).get('createCommitOnBranch')
        if type(result) is not dict or result.get('clientMutationId') != mutation_id:
            raise ClaimRejected('ambiguous commit response; no retry')
        self._valid_ref(result.get('ref'))
        commit = result.get('commit')
        if (type(commit) is not dict or not _oid(commit.get('oid')) or commit['oid'] == head
                or self._parents(commit) != (head,)):
            raise ClaimRejected('unexpected committed parent; no retry')
        parents, committed = self._commit(commit['oid'])
        if parents != (head,) or committed != raw:
            raise ClaimRejected('committed ledger bytes mismatch; no retry')
        # Failure after successful CAS burns the reservation conservatively.
        self._check_time(record)
        return True
