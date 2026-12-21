import unittest
from plan_engine import PlanRejected, digest, next_cycle, schedule, run_cycles

REV = 'a' * 40


def task(i, needs=(), resource=None):
    return dict(id=i, needs=list(needs), adapter='verify', resource=resource or i)


class PlanTests(unittest.TestCase):
    def setUp(self):
        self.profile = {'version': 1, 'tasks': [task('a'), task('b'), task('c', ['a', 'b'])]}

    def proof(self, status='qualified', revision=REV):
        return dict(revision=revision, profile=digest(self.profile), status=status, proof_sha256='b' * 64)

    def test_parallel_then_resume(self):
        p = self.profile
        first = schedule(p, REV, {}, adapters=['verify'])
        self.assertEqual(first['ready'], ['a', 'b'])
        self.assertEqual(next_cycle(first, first['fingerprint']), 'no_progress')
        second = schedule(p, REV, {'a': self.proof(), 'b': self.proof()}, adapters=['verify'])
        self.assertEqual(second['ready'], ['c'])
        last = schedule(p, REV, dict.fromkeys(['a','b','c'], self.proof()), adapters=['verify'])
        self.assertEqual(next_cycle(last), 'complete')

    def test_stale_failed_and_premature_proofs(self):
        evidence = {'a': self.proof(revision='c'*40), 'b': self.proof('failed'), 'c': self.proof()}
        state = schedule(self.profile, REV, evidence, adapters=['verify'])
        self.assertEqual(state['qualified'], [])
        self.assertEqual(state['ready'], ['a'])
        self.assertEqual(state['blocked']['b'], 'failed_requires_diagnosis')

    def test_missing_adapter(self):
        state = schedule(self.profile, REV, {})
        self.assertEqual(next_cycle(state), 'blocked')

    def test_exclusive_resource_and_cap(self):
        profile = {'version': 1, 'tasks': [task('a', resource='same'),task('b', resource='same'),task('c')]}
        state = schedule(profile, REV, {}, adapters=['verify'])
        self.assertEqual(state['ready'], ['a','c'])
        self.assertEqual(state['deferred'], ['b'])
        self.assertEqual(next_cycle(state, cycle=1, max_cycles=1), 'cycle_limit')

    def test_automatic_cycle_and_checkpoint(self):
        events = []
        calls = []
        def verify(task, revision, profile_hash):
            calls.append(task['id'])
            return self.proof()
        state, decision = run_cycles(self.profile, REV, {}, adapters={'verify': verify}, checkpoint=events.append)
        self.assertEqual(decision, 'complete')
        self.assertEqual(calls[-1], 'c')
        self.assertEqual(set(calls), {'a','b','c'})
        self.assertEqual(events[-1]['state']['qualified'], ['a','b','c'])
        calls.clear()
        _, decision = run_cycles(self.profile, REV, events[-1]['evidence'], adapters={'verify': verify}, checkpoint=events.append)
        self.assertEqual(decision, 'complete')
        self.assertEqual(calls, [])

    def test_cycle_rejected(self):
        with self.assertRaises(PlanRejected):
            schedule({'version':1,'tasks':[task('a',['b']),task('b',['a'])]}, REV, {})


if __name__ == '__main__':
    unittest.main()
