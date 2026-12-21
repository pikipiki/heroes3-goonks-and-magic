"""Bounded generic request/response contract and fixture-only transport.

This is NOT a live provider protocol, tokenizer, or HTTP client.
"""
from __future__ import annotations

from dataclasses import dataclass
import hashlib
import json
from typing import Callable, Mapping

from durable import canonical
from policy import Lot, Rejected, Reservation, Usage, nonnegative

MAX_REQUEST_BYTES = 256 * 1024
MAX_RESPONSE_BYTES = 512 * 1024


@dataclass(frozen=True)
class Request:
    body: bytes
    digest: str
    model: str
    reservation: Reservation


def prepare(lot: Lot, reservation: Reservation, model: str, instruction: str,
            inputs: Mapping[str, bytes]) -> Request:
    expected = dict(lot.input_hashes)
    if set(inputs) != set(expected) or not isinstance(instruction, str) or not instruction.strip():
        raise Rejected('input set or instruction invalid')
    if not isinstance(model, str) or not model.strip() or len(model) > 200:
        raise Rejected('invalid model identifier')
    if len(instruction) > 16_384:
        raise Rejected('instruction byte bound')
    if any(not isinstance(raw, bytes) for raw in inputs.values()):
        raise Rejected('inputs must be caller-supplied bytes')
    if sum(map(len, inputs.values())) > MAX_REQUEST_BYTES:
        raise Rejected('input byte bound')
    files = []
    for path, digest in sorted(expected.items()):
        raw = inputs[path]
        if hashlib.sha256(raw).hexdigest() != digest:
            raise Rejected('input hash mismatch')
        try:
            files.append({'path': path, 'sha256': digest, 'text': raw.decode('utf-8', 'strict')})
        except UnicodeError as exc:
            raise Rejected('input must be UTF-8') from exc
    payload = {'schema': 1, 'attempt': reservation.id, 'lot': lot.id,
               'baseline_sha': lot.baseline_sha, 'model': model, 'effort': reservation.effort.value,
               'limits': {'input': reservation.limits.input, 'output': reservation.limits.output},
               'instruction': instruction, 'inputs': files, 'writes': list(lot.writes),
               'test_ids': list(lot.tests)}
    body = canonical(payload)
    if len(body) > MAX_REQUEST_BYTES:
        raise Rejected('request byte bound')
    return Request(body, hashlib.sha256(body).hexdigest(), model, reservation)


def _pairs(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise Rejected('duplicate JSON key')
        result[key] = value
    return result


def _nonfinite(value):
    raise Rejected('nonfinite JSON value')


def _exact(obj, keys):
    if type(obj) is not dict or set(obj) != set(keys):
        raise Rejected('unexpected response schema')


@dataclass(frozen=True)
class Candidate:
    files: tuple[tuple[str, str], ...]
    digest: str


@dataclass(frozen=True)
class Decoded:
    finish: str
    usage: Usage
    candidate: Candidate | None


def decode(raw: bytes, request: Request, lot: Lot) -> Decoded:
    if type(raw) is not bytes or not 0 < len(raw) <= MAX_RESPONSE_BYTES:
        raise Rejected('response byte bound')
    try:
        obj = json.loads(raw.decode('utf-8', 'strict'), object_pairs_hook=_pairs,
                         parse_constant=_nonfinite)
        _exact(obj, ('schema', 'request_sha256', 'model', 'effort', 'finish', 'usage', 'files'))
        if (type(obj['schema']) is not int or obj['schema'] != 1
                or obj['request_sha256'] != request.digest or obj['model'] != request.model
                or obj['effort'] != request.reservation.effort.value):
            raise Rejected('response/request binding mismatch')
        if obj['finish'] not in ('stop', 'length'):
            raise Rejected('unrecognized finish reason')
        counts = obj['usage']
        _exact(counts, ('input_hit', 'input_miss', 'output', 'total'))
        if not all(nonnegative(value) for value in counts.values()):
            raise Rejected('usage must contain nonnegative integers')
        usage = Usage(counts['input_hit'], counts['input_miss'], counts['output'])
        if (usage.input_hit + usage.input_miss + usage.output != counts['total']
                or usage.input_hit + usage.input_miss > request.reservation.limits.input
                or usage.output > request.reservation.limits.output):
            raise Rejected('usage total or bounds mismatch')
        outputs = obj['files']
        if type(outputs) is not list:
            raise Rejected('outputs must be an array')
        if obj['finish'] == 'length':
            if outputs:
                raise Rejected('truncated artifact must be discarded by trusted adapter')
            return Decoded('length', usage, None)
        files = {}
        for item in outputs:
            _exact(item, ('path', 'text'))
            path, body = item['path'], item['text']
            if type(path) is not str or path not in lot.writes or path in files or type(body) is not str:
                raise Rejected('unauthorized or duplicate output')
            body.encode('utf-8', 'strict')
            files[path] = body
        if set(files) != set(lot.writes):
            raise Rejected('incomplete write set')
        ordered = tuple(sorted(files.items()))
        return Decoded('stop', usage, Candidate(ordered, hashlib.sha256(canonical(ordered)).hexdigest()))
    except (UnicodeError, RecursionError, ValueError, TypeError) as exc:
        raise Rejected('invalid bounded response') from exc


class FixtureTransport:
    """Trusted synthetic callback. No networking, subprocess, token or retry logic."""
    def __init__(self, respond: Callable[[Request], bytes]):
        self._respond = respond

    def send(self, request: Request) -> bytes:
        return self._respond(request)
