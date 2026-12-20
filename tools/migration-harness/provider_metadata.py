"""Read-only provider discovery. This module cannot request a completion."""
from __future__ import annotations

import http.client
import json
import os
import ssl
import sys
from typing import Any

HOST = 'api.deepseek.com'
PATH = '/models'
MODEL = 'deepseek-flash'
MAX_BYTES = 128 * 1024
MAX_CONTEXT = 1_048_576
MAX_OUTPUT = 393_216
EFFORTS = frozenset(('low', 'high', 'max'))


class ProbeError(ValueError):
    """Fixed diagnostic only; never includes response bodies or credentials."""


def pairs(items):
    result = {}
    for key, value in items:
        if key in result:
            raise ProbeError('duplicate provider metadata key')
        result[key] = value
    return result


def nonfinite(_value):
    raise ProbeError('invalid numeric metadata')


def bounded_int(value, bound):
    return type(value) is int and 0 < value <= bound


def parse_metadata(raw: bytes) -> dict[str, Any]:
    if type(raw) is not bytes or not 0 < len(raw) <= MAX_BYTES:
        raise ProbeError('invalid provider response size')
    try:
        body = json.loads(raw.decode('utf-8', 'strict'), object_pairs_hook=pairs, parse_constant=nonfinite)
    except (ValueError, UnicodeError, RecursionError):
        raise ProbeError('invalid provider JSON') from None
    if type(body) is not dict or body.get('object') != 'list' or type(body.get('data')) is not list:
        raise ProbeError('invalid model list')
    matches = [item for item in body['data'] if type(item) is dict and item.get('id') == MODEL]
    if len(matches) != 1:
        raise ProbeError('approved model missing or duplicated')
    model = matches[0]
    if model.get('object') != 'model' or model.get('owned_by') != 'deepseek':
        raise ProbeError('unexpected model owner')
    context, output = model.get('context_window'), model.get('max_output_tokens')
    if not bounded_int(context, MAX_CONTEXT) or not bounded_int(output, MAX_OUTPUT) or output > context:
        raise ProbeError('unapproved model bounds')
    effort = model.get('effort')
    levels = effort.get('supported_levels') if type(effort) is dict else None
    if type(levels) is not list or any(type(level) is not str for level in levels) or set(levels) != EFFORTS:
        raise ProbeError('unapproved effort capabilities')
    modalities = model.get('input_modalities')
    if type(modalities) is not list or 'text' not in modalities or model.get('output_modalities') != ['text']:
        raise ProbeError('unexpected modality')
    return {'model': MODEL, 'context_window': context, 'max_output_tokens': output,
            'effort_levels': sorted(EFFORTS), 'completion_requested': False}


def fetch_metadata(key: str) -> dict[str, Any]:
    if not isinstance(key, str) or not key or len(key) > 1024 or any(ord(char) < 33 or ord(char) > 126 for char in key):
        raise ProbeError('missing or malformed credential')
    connection = http.client.HTTPSConnection(HOST, 443, timeout=10, context=ssl.create_default_context())
    try:
        connection.request('GET', PATH, headers={'Authorization': 'Bearer ' + key, 'Accept': 'application/json',
                                               'Accept-Encoding': 'identity', 'Connection': 'close'})
        response = connection.getresponse()
        if response.status != 200:
            raise ProbeError('provider metadata request rejected')
        if (response.getheader('Content-Type', '').split(';', 1)[0].strip().lower() != 'application/json'
                or response.getheader('Content-Encoding', 'identity').lower() != 'identity'):
            raise ProbeError('unexpected response encoding')
        return parse_metadata(response.read(MAX_BYTES + 1))
    except ProbeError:
        raise
    except Exception:
        raise ProbeError('provider metadata connection failed') from None
    finally:
        connection.close()


if __name__ == '__main__':
    try:
        summary = fetch_metadata(os.environ.get('DEEPSEEK_API_KEY', ''))
    except ProbeError as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
    print(json.dumps(summary, sort_keys=True))
