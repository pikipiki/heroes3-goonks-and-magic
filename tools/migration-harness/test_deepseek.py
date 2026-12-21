import hashlib
import json
from dataclasses import replace
from unittest import TestCase
from unittest.mock import patch, Mock

from durable import canonical
from policy import Effort, Limits, Lot, Rates, Rejected, Reservation
from transport import prepare, decode, MAX_RESPONSE_BYTES
from deepseek_protocol import MODEL, PEAK_RATES, MAX_WIRE_RESPONSE_BYTES, prepare_wire, adapt_provider_response
from deepseek_http import DeepSeekTransport, _post_once
from deepseek_canary import CanaryApproval, CANARY_LIMITS, CANARY_AMOUNT, plan_canary
from deepseek_protocol import MODEL_REVISION

RAW = b'export function increment(n) { return n + 1; }'
LOT = Lot('a', 'a' * 40, (('utility.js', hashlib.sha256(RAW).hexdigest()),),
          ('utility.ts',), ('utility-contract',))
LIMITS = Limits(1000, 100)
AMOUNT = LIMITS.input * PEAK_RATES.input_miss + LIMITS.output * PEAK_RATES.output


def request(effort=Effort.NONE):
    reservation = Reservation(1, LOT.id, effort, AMOUNT, LIMITS, PEAK_RATES)
    return prepare(LOT, reservation, MODEL, 'Add a type annotation', {'utility.js': RAW})


def provider(wire, finish='stop'):
    content = {'request_sha256': wire.request.digest,
               'files': [{'path': 'utility.ts', 'text': 'export const value: number = 1;'}]}
    return {'id': 'fixture-id', 'object': 'chat.completion', 'created': 1,
            'model': MODEL, 'choices': [{'index': 0, 'message': {'role': 'assistant',
                        'content': json.dumps(content)}, 'logprobs': None, 'finish_reason': finish}],
            'system_fingerprint': 'fixture-system', 'usage': {'prompt_tokens': 100, 'completion_tokens': 20,
                 'total_tokens': 120, 'prompt_cache_hit_tokens': 10, 'prompt_cache_miss_tokens': 90,
                 'prompt_tokens_details': {'cached_tokens': 10}}}


class ProtocolTests(TestCase):
    def test_explicit_none_low_high(self):
        for effort in Effort:
            with self.subTest(effort=effort):
                wire = prepare_wire(request(effort))
                payload = json.loads(wire.body)
                self.assertEqual(payload['model'], MODEL)
                self.assertEqual(payload['reasoning_effort'], effort.value)
                self.assertEqual(payload['thinking']['type'],
                                 'disabled' if effort is Effort.NONE else 'enabled')
                self.assertEqual(payload['max_tokens'], LIMITS.output)
                self.assertFalse(payload['stream'])
                self.assertNotIn('tools', payload)
                self.assertEqual(payload['response_format'], {'type': 'json_object'})
                self.assertEqual(json.loads(payload['messages'][1]['content'])['request_sha256'], wire.request.digest)

    def test_reject_alias_low_rate_and_tampered_body(self):
        original = request()
        for bad in (replace(original, model='deepseek-v4-pro'),
                    replace(original, digest='0'*64),
                    replace(original, reservation=replace(original.reservation, rates=Rates(0, 1, 1))),
                    replace(original, reservation=replace(original.reservation, amount=AMOUNT-1))):
            with self.assertRaises(Rejected):
                prepare_wire(bad)

    def test_provider_usage_and_write_set_bound(self):
        wire = prepare_wire(request())
        result = decode(adapt_provider_response(canonical(provider(wire)), wire), wire.request, LOT)
        self.assertEqual(result.usage.input_hit, 10)
        self.assertEqual(result.usage.input_miss, 90)
        self.assertEqual(result.usage.output, 20)
        self.assertEqual(result.candidate.files[0][0], 'utility.ts')

    def test_length_discards_content_and_accounts_tokens(self):
        wire = prepare_wire(request(Effort.HIGH))
        fixture = provider(wire, 'length')
        fixture['choices'][0]['message']['content'] = 'truncated unsafe unparseable content'
        fixture['usage']['completion_tokens_details'] = {'reasoning_tokens': 12}
        result = decode(adapt_provider_response(canonical(fixture), wire), wire.request, LOT)
        self.assertEqual(result.finish, 'length')
        self.assertIsNone(result.candidate)
        self.assertEqual(result.usage.output, 20)

    def test_reject_malformed_usage(self):
        wire = prepare_wire(request())
        for patch_data in ({'prompt_tokens': True}, {'total_tokens': 121},
                           {'prompt_cache_hit_tokens': 12}, {'prompt_tokens_details': {'cached_tokens': True}},
                           {'completion_tokens': 101, 'total_tokens': 201},
                           {'completion_tokens_details': {'reasoning_tokens': 21}},
                           {'server_tool_use': {'tool_search': 1}}, {'unknown_cost': 1}):
            with self.subTest(patch_data=patch_data), self.assertRaises(Rejected):
                fixture = provider(wire)
                fixture['usage'].update(patch_data)
                adapt_provider_response(canonical(fixture), wire)

    def test_reject_wrong_digest_write_set_or_model_supplied_billing(self):
        wire = prepare_wire(request())
        for changes in ({'request_sha256': 'x'}, {'files': []}, {'files': [{'path':'../escape','text':'x'}]},
                        {'files': [{'path':'utility.ts','text':'x'}]*2}, {'usage': {'total': 1}},
                        {'files': [{'path':'utility.ts','text':'\ud800'}]}):
            with self.subTest(changes=changes), self.assertRaises(Rejected):
                fixture = provider(wire)
                content = json.loads(fixture['choices'][0]['message']['content'])
                content.update(changes)
                fixture['choices'][0]['message']['content'] = json.dumps(content)
                adapt_provider_response(canonical(fixture), wire)

    def test_reject_unexpected_completion(self):
        wire = prepare_wire(request())
        for finish in ('content_filter', 'aborted', 'tool_calls', 'insufficient_system_resource'):
            with self.subTest(finish=finish), self.assertRaises(Rejected):
                adapt_provider_response(canonical(provider(wire, finish)), wire)
        bad = provider(wire)
        bad['choices'][0]['message']['tool_calls'] = [{'id':'fixture'}]
        with self.assertRaises(Rejected):
            adapt_provider_response(canonical(bad), wire)
        with self.assertRaises(Rejected):
            adapt_provider_response(canonical(provider(wire)), replace(wire, digest='0'*64))

    def test_reject_duplicate_and_oversize_json(self):
        wire = prepare_wire(request())
        for raw in (b'{"id":"a","id":"b"}', b'NaN', b'x'*(MAX_WIRE_RESPONSE_BYTES+1)):
            with self.assertRaises(Rejected):
                adapt_provider_response(raw, wire)


class HTTPTests(TestCase):
    def setUp(self):
        # Only inert HTTPSConnection fixtures may bypass the deliberately closed gate.
        gate = patch('deepseek_http.require_canary_authorization')
        gate.start()
        self.addCleanup(gate.stop)

    def fixture(self, status=200, data=b'{}', headers=None):
        wire = prepare_wire(request())
        response = Mock(status=status)
        contents = {'Content-Type':'application/json', 'Content-Length':str(len(data))}
        if headers:
            contents.update(headers)
        response.getheader.side_effect = lambda name, default=None: contents.get(name, default)
        response.read.return_value = data
        connection = Mock()
        connection.getresponse.return_value = response
        return wire, connection, response

    @patch('deepseek_http.http.client.HTTPSConnection')
    def test_fixed_origin_one_exchange(self, client):
        wire, connection, response = self.fixture()
        client.return_value = connection
        self.assertEqual(_post_once(wire, 'test-key'), b'{}')
        args, kwargs = client.call_args
        self.assertEqual(args, ('api.deepseek.com', 443))
        self.assertTrue(kwargs['context'].check_hostname)
        self.assertEqual(kwargs['context'].verify_mode.name, 'CERT_REQUIRED')
        self.assertEqual(connection.request.call_args.args, ('POST', '/chat/completions'))
        self.assertEqual(connection.request.call_args.kwargs['body'], wire.body)
        self.assertEqual(connection.request.call_args.kwargs['headers']['Authorization'], 'Bearer test-key')
        response.read.assert_called_once_with(MAX_WIRE_RESPONSE_BYTES + 1)
        connection.close.assert_called_once_with()

    @patch('deepseek_http.http.client.HTTPSConnection')
    def test_no_redirect_retry_or_error_body_read(self, client):
        for status in (301, 302, 307, 400, 429, 500):
            wire, connection, response = self.fixture(status=status)
            client.return_value = connection
            with self.subTest(status=status), self.assertRaises(Rejected):
                _post_once(wire, 'test-key')
            connection.request.assert_called_once()
            response.read.assert_not_called()
            connection.close.assert_called_once()

    @patch('deepseek_http.http.client.HTTPSConnection')
    def test_bound_and_encoding(self, client):
        for headers in ({'Content-Length':str(MAX_WIRE_RESPONSE_BYTES+1)},
                        {'Content-Encoding':'gzip'}, {'Content-Type':'text/html'},
                        {'Content-Length':'2,2'}, {'Content-Length':'123'}):
            wire, connection, response = self.fixture(headers=headers)
            client.return_value = connection
            with self.subTest(headers=headers), self.assertRaises(Rejected):
                _post_once(wire, 'test-key')
            connection.close.assert_called_once()

    @patch('deepseek_http.http.client.HTTPSConnection')
    def test_fail_closed_and_redact_exceptions(self, client):
        wire, connection, _ = self.fixture()
        with self.assertRaises(Rejected):
            DeepSeekTransport().send(wire.request)
        with self.assertRaises(Rejected):
            _post_once(wire, 'test-key\r\nX-injected: value')
        client.assert_not_called()
        connection.request.side_effect = RuntimeError('test-key private body')
        client.return_value = connection
        with self.assertRaises(Rejected) as caught:
            _post_once(wire, 'test-key')
        self.assertNotIn('test-key', str(caught.exception))
        self.assertIsNone(caught.exception.__cause__)
        connection.request.assert_called_once()
        connection.close.assert_called_once()


class CanaryTests(TestCase):
    @patch('deepseek_http.http.client.HTTPSConnection')
    def test_no_dispatch_even_with_plausible_but_unverified_approval(self, client):
        reservation = Reservation(1, 'synthetic-canary', Effort.NONE, CANARY_AMOUNT, CANARY_LIMITS, PEAK_RATES)
        wire = plan_canary(reservation)
        approval = CanaryApproval(wire.digest, MODEL_REVISION, 1, CANARY_AMOUNT, True,
                                  'approval-fixture', 'provider-proof-fixture', 'budget-fixture')
        self.assertGreater(CANARY_AMOUNT, 250_000_000)
        for bad in (None, replace(approval, cap_nano_usd=1),
                    replace(approval, explicit_live_approval=False),
                    replace(approval, reservation_id=2), approval):
            with self.subTest(bad=bad), self.assertRaises(Rejected):
                _post_once(wire, 'dummy-key', bad)
        with self.assertRaises(Rejected):
            _post_once(prepare_wire(request()), 'dummy-key', approval)
        client.assert_not_called()
