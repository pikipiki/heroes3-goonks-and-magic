"""Fixed-origin single-attempt HTTPS implementation; live dispatch remains disabled."""
from __future__ import annotations

import http.client
import re
import ssl

from deepseek_protocol import WireRequest, MAX_WIRE_RESPONSE_BYTES, prepare_wire
from deepseek_canary import CanaryApproval, require_canary_authorization
from policy import Rejected
from transport import Request

_HOST = 'api.deepseek.com'
_PATH = '/chat/completions'
_TIMEOUT = 120


def _post_once(wire: WireRequest, api_key: str, approval: CanaryApproval | None = None) -> bytes:
    """Future trusted dispatcher only; no redirects/proxies/retries, no body logging.

    This is deliberately private and is not reachable from Controller or the
    disabled DeepSeekTransport. Tests patch HTTPSConnection with inert fixtures.
    """
    require_canary_authorization(wire, approval)
    if wire != prepare_wire(wire.request):
        raise Rejected('wire/request binding mismatch')
    if type(api_key) is not str or re.fullmatch(r'[A-Za-z0-9_-]{1,512}', api_key) is None:
        raise Rejected('invalid credential')
    connection = None
    try:
        context = ssl.create_default_context()
        connection = http.client.HTTPSConnection(_HOST, 443, timeout=_TIMEOUT, context=context)
        connection.request('POST', _PATH, body=wire.body, headers={
            'Authorization': 'Bearer ' + api_key,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Accept-Encoding': 'identity',
            'Connection': 'close',
        })
        response = connection.getresponse()
        if response.status != 200:  # no redirect and no body consumed from error response
            raise Rejected('provider non-success status; billing reconciliation required')
        content_type = response.getheader('Content-Type', '')
        encoding = response.getheader('Content-Encoding', 'identity')
        length = response.getheader('Content-Length')
        if (content_type.split(';', 1)[0].strip().lower() != 'application/json'
                or encoding.strip().lower() != 'identity'):
            raise Rejected('unexpected provider media or encoding')
        if length is not None and (not re.fullmatch(r'[0-9]{1,10}', length)
                                   or int(length) > MAX_WIRE_RESPONSE_BYTES):
            raise Rejected('provider content length bound')
        body = response.read(MAX_WIRE_RESPONSE_BYTES + 1)
        if (type(body) is not bytes or not 0 < len(body) <= MAX_WIRE_RESPONSE_BYTES
                or length is not None and int(length) != len(body)):
            raise Rejected('provider body length bound')
        return body
    except Rejected:
        raise
    except Exception:
        # Never include exception strings (header/body or credential could be present).
        raise Rejected('provider exchange failed; billing reconciliation required') from None
    finally:
        if connection is not None:
            try:
                connection.close()
            except Exception:
                pass


class DeepSeekTransport:
    """Live sending fail-closed until a real preflight hard-bound proof exists."""
    def send(self, request: Request) -> bytes:
        prepare_wire(request)
        raise Rejected('live disabled: no qualified provider token bound or budget authority')
