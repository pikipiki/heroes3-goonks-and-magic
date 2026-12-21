import hashlib
import json
import sqlite3
from dataclasses import replace
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from controller import Controller, Validation
from durable import DurableLedger, canonical
from policy import Effort, Evidence, Limits, Lot, Outcome, Rates, Rejected, Usage
from transport import FixtureTransport, MAX_RESPONSE_BYTES

RAW = b'export function increment(n) { return n + 1; }'
H = hashlib.sha256(RAW).hexdigest()
A = Lot('a', 'a' * 40, (('utility.js', H),), ('utility.ts',), ('utility-contract',))
B = replace(A, id='b', writes=('other.ts',))
L = Limits(100, 100)
R = Rates(1, 10, 20)
U = {'input_hit': 20, 'input_miss': 10, 'output': 10, 'total': 40}
E = Evidence(baseline_passed=True, policy_passed=True, typecheck_passed=True, semantic_passed=True)


def fixture(request):
    body = json.loads(request.body)
    return {'schema': 1, 'request_sha256': request.digest, 'model': request.model,
            'effort': request.reservation.effort.value, 'finish': 'stop', 'usage': dict(U),
            'files': [{'path': path, 'text': 'export const value: number = 1;'} for path in body['writes']]}


def evidence(pending, observations=E):
    return Validation(pending.lot.id, pending.lot.baseline_sha, pending.reservation.id,
                      pending.candidate.digest, observations)


class ControllerTests(unittest.TestCase):
    def setUp(self):
        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name) / 'ledger.sqlite'

    def ledger(self, create=True, cap=10000):
        ledger = DurableLedger(self.path, (A, B), cap, 7000, create=create)
        self.addCleanup(ledger.close)
        return ledger

    def controller(self, ledger, mutate=lambda r: r):
        self.requests = []
        def respond(request):
            self.requests.append(request)
            self.assertIn(request.reservation.id, ledger.snapshot()['pending'])
            return canonical(mutate(fixture(request)))
        return Controller((A, B), ledger, FixtureTransport(respond))

    @staticmethod
    def attempt(controller, lot='a', raw=RAW):
        return controller.attempt(lot, 'synthetic', 'migrate utility contract', {'utility.js': raw}, L, R)

    def test_pass_retains_and_restores_accounting(self):
        with self.ledger() as ledger:
            controller = self.controller(ledger)
            pending = self.attempt(controller)
            self.assertEqual(len(self.requests), 1)
            self.assertEqual(ledger.snapshot()['reserved_nano_usd'], 3000)
            with self.assertRaises(Rejected):
                controller.finish(pending, replace(evidence(pending), candidate_digest='invalid'))
            self.assertEqual(controller.finish(pending, evidence(pending)), (Outcome.PASS, 320))
            with self.assertRaises(Rejected):
                controller.finish(pending, evidence(pending))
        with self.ledger(False) as recovered:
            self.assertEqual(recovered.snapshot()['spent_nano_usd']['a'], 320)
            self.assertFalse(recovered.snapshot()['halted'])
            with self.assertRaises(Rejected):
                recovered.reserve('a', L, R)

    def test_restart_unknown_charge_blocks_all_new_calls(self):
        with self.ledger() as ledger:
            self.attempt(self.controller(ledger))
        with self.ledger(False) as recovered:
            self.assertTrue(recovered.snapshot()['halted'])
            self.assertEqual(recovered.snapshot()['reserved_nano_usd'], 3000)
            with self.assertRaises(Rejected):
                recovered.reserve('b', L, R)
        with self.ledger(False) as recovered:
            self.assertTrue(recovered.snapshot()['halted'])

    def test_lock_config_and_missing_journal(self):
        with self.assertRaises(Rejected):
            self.ledger(False)
        with self.ledger() as ledger:
            with self.assertRaises((Rejected, BlockingIOError)):
                self.ledger(False)
            with self.assertRaises(Rejected):
                Controller((B, A), ledger, FixtureTransport(lambda r: b''))
        with self.assertRaises(Rejected):
            self.ledger(False, cap=20000)
        with self.assertRaises(Rejected):
            self.ledger(True)

    def test_commit_visible_to_independent_reader_before_dispatch(self):
        with self.ledger() as ledger:
            def read_committed(request):
                with sqlite3.connect(self.path) as reader:
                    (raw,) = reader.execute('SELECT payload FROM events ORDER BY seq DESC LIMIT 1').fetchone()
                event = json.loads(raw)
                self.assertEqual(event['kind'], 'reserve')
                self.assertEqual(event['id'], request.reservation.id)
                self.assertEqual(event['amount'], 3000)
                return canonical(fixture(request))
            ctl = Controller((A, B), ledger, FixtureTransport(read_committed))
            pending = self.attempt(ctl)
            self.assertEqual(ctl.finish(pending, evidence(pending))[0], Outcome.PASS)

    def test_bad_input_no_dispatch_or_charge(self):
        with self.ledger() as ledger:
            controller = self.controller(ledger)
            with self.assertRaises(Rejected):
                self.attempt(controller, raw=b'modified')
            self.assertEqual(self.requests, [])
            self.assertEqual(ledger.snapshot()['reserved_nano_usd'], 0)
            self.assertEqual(ledger.snapshot()['spent_nano_usd']['a'], 0)
            with self.assertRaises(Rejected):
                self.attempt(controller)

    def test_truncation_terminal_and_charge_known(self):
        with self.ledger() as ledger:
            controller = self.controller(ledger, lambda r: {**r, 'finish': 'length', 'files': []})
            self.assertIsNone(self.attempt(controller))
            self.assertFalse(ledger.snapshot()['halted'])
            self.assertEqual(ledger.snapshot()['spent_nano_usd']['a'], 320)
            with self.assertRaises(Rejected):
                self.attempt(controller)
            self.assertEqual(len(self.requests), 1)

    def test_invalid_response_retains_reservation_and_halts(self):
        for idx, mutate in enumerate((
                lambda r: {**r, 'schema': True},
                lambda r: {**r, 'request_sha256': 'wrong'},
                lambda r: {**r, 'files': [{'path': '../escape.ts', 'text': 'x'}]},
                lambda r: {**r, 'files': r['files'] * 2},
                lambda r: {**r, 'files': []},
                lambda r: {**r, 'usage': {**U, 'output': True}},
                lambda r: {**r, 'usage': {**U, 'output': 101, 'total': 131}},
                lambda r: {**r, 'usage': {**U, 'total': 41}},
                lambda r: {**r, 'extra': []},
        )):
            with self.subTest(idx=idx):
                path = Path(self.tmp.name) / f'bad-{idx}.sqlite'
                with DurableLedger(path, (A, B), 10000, 7000, create=True) as ledger:
                    controller = self.controller(ledger, mutate)
                    with self.assertRaises(Rejected):
                        self.attempt(controller)
                    self.assertTrue(ledger.snapshot()['halted'])
                    self.assertEqual(ledger.snapshot()['reserved_nano_usd'], 3000)
                    with self.assertRaises(Rejected):
                        self.attempt(controller, 'b')
                    self.assertEqual(len(self.requests), 1)

    def test_duplicate_json_and_oversize_response(self):
        for idx, raw in enumerate((b'{"schema":1,"schema":1}', b'x' * (MAX_RESPONSE_BYTES + 1), b'\xff')):
            path = Path(self.tmp.name) / f'raw-{idx}.sqlite'
            with DurableLedger(path, (A, B), 10000, 7000, create=True) as ledger:
                controller = Controller((A, B), ledger, FixtureTransport(lambda req: raw))
                with self.assertRaises(Rejected):
                    self.attempt(controller)
                self.assertTrue(ledger.snapshot()['halted'])

    def test_model_fault_allows_explicit_bounded_escalation(self):
        with self.ledger() as ledger:
            controller = self.controller(ledger)
            first = self.attempt(controller)
            e = replace(E, typecheck_passed=False, semantic_passed=None)
            self.assertEqual(controller.finish(first, evidence(first, e))[0], Outcome.MODEL_TYPECHECK)
            second = self.attempt(controller)
            self.assertEqual(second.reservation.effort, Effort.LOW)
            self.assertEqual(controller.finish(second, evidence(second, e))[0], Outcome.MODEL_TYPECHECK)
            with self.assertRaises(Rejected):
                self.attempt(controller)
            self.assertEqual(len(self.requests), 2)

    def test_timeout_no_implicit_retry_or_charge_release(self):
        with self.ledger() as ledger:
            requests = []
            def timeout(request):
                requests.append(request)
                raise TimeoutError('synthetic')
            controller = Controller((A, B), ledger, FixtureTransport(timeout))
            with self.assertRaises(Rejected):
                self.attempt(controller)
            self.assertEqual(len(requests), 1)
            self.assertTrue(ledger.snapshot()['halted'])
            self.assertEqual(ledger.snapshot()['reserved_nano_usd'], 3000)


if __name__ == '__main__':
    unittest.main()
