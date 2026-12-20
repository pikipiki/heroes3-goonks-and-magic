"""Synthetic GraphQL service verifies the exact CAS protocol, never calls GitHub."""
from base64 import b64decode
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
import hashlib
import json
from threading import Barrier, Lock
import unittest

from github_budget_store import (APPEND_MUTATION, COMMIT_QUERY, HEAD_QUERY, LEDGER_PATH,
                                 BudgetPolicy, GitHubBudgetStore, genesis_payload)
from one_shot_claim import ClaimIntent, ClaimRecord, ClaimRejected

GENESIS = '1' * 40
REPO = 'example/synthetic'
BRANCH = 'budget-ledger/test'
POLICY = BudgetPolicy('qualification', 'test-account', 'test-project', 'v1', 100, max_claims=8)
NOW = 100


def make_record(nonce='first', amount=30):
    intent = ClaimIntent(nonce, POLICY.account, POLICY.project, 'a'*64, 'model-v1',
                         POLICY.policy_revision, amount-1, 1, 0, 1, 1,
                         amount, '123', 1, NOW-1, NOW+100)
    return ClaimRecord(intent, intent.digest, NOW)


class FakeGitHub:
    def __init__(self):
        self.head = GENESIS
        self.commits = {GENESIS: ((), genesis_payload(POLICY))}
        self.mutex = Lock()
        self.mutations = 0
        self.barrier = None
        self.lost_response = False
        self.bad_mutation_id = False
        self.bad_parent_result = False
        self.bad_file = False
        self.partial_response = False
        self.audit_reads = 0
        self.reject_mutation = False

    @staticmethod
    def _parents(parents):
        return {'totalCount':len(parents),'nodes':[{'oid':p} for p in parents]}

    def _ref(self, include_target):
        return {'name':BRANCH, 'prefix':'refs/heads/', **({'target':{'__typename':'Commit','oid':self.head}} if include_target else {})}

    @staticmethod
    def _repo(**fields):
        return {'data':{'repository':{'nameWithOwner':REPO,**fields}}}

    def append_direct(self, raw, parents=None):
        """Simulate a tampering writer or unrelated commit for audit tests."""
        prior = (self.head,) if parents is None else parents
        oid = hashlib.sha1(raw + ''.join(prior).encode()).hexdigest()
        self.commits[oid] = prior, raw
        self.head = oid
        return oid

    def __call__(self, doc, variables):
        if doc == HEAD_QUERY:
            assert variables == {'owner':'example','repo':'synthetic','ref':'refs/heads/'+BRANCH}
            with self.mutex:
                self.audit_reads += 1
                return self._repo(ref=self._ref(True) if self.head else None)
        if doc == COMMIT_QUERY:
            assert variables['owner']=='example' and variables['repo']=='synthetic' and variables['path']==LEDGER_PATH
            with self.mutex:
                oid = variables['oid']; pair = self.commits.get(oid)
                if pair is None:
                    return self._repo(object=None)
                parents, raw = pair
                file = {'mode':0o100644,'object':{'__typename':'Blob','byteSize':len(raw),
                            'isBinary':False,'isTruncated':self.bad_file,'text':raw.decode('ascii')}}
                return self._repo(object={'__typename':'Commit','oid':oid,'parents':self._parents(parents),'file':file})
        if doc == APPEND_MUTATION:
            v=variables['input']; assert set(variables)=={'input'}
            assert v['branch']=={'repositoryNameWithOwner':REPO,'branchName':BRANCH}
            assert v['message']=={'headline':'Reserve synthetic shared budget'}
            assert len(v['fileChanges']['additions'])==1 and set(v['fileChanges'])=={'additions'}
            f=v['fileChanges']['additions'][0]; assert f['path']==LEDGER_PATH
            raw=b64decode(f['contents'], validate=True)
            if self.barrier:
                self.barrier.wait(timeout=5)
            with self.mutex:
                self.mutations+=1
                if self.reject_mutation or self.head!=v['expectedHeadOid']:
                    return {'data':{'createCommitOnBranch':None},'errors':[{'message':'expected head differs'}]}
                prior=self.head
                oid=self.append_direct(raw)
                out = {'data':{'createCommitOnBranch':{
                    'clientMutationId':'wrong' if self.bad_mutation_id else v['clientMutationId'],
                    'commit':{'oid':oid,'parents':self._parents((GENESIS if self.bad_parent_result else prior,))},
                    'ref':self._ref(False)}}}
                if self.lost_response:
                    raise TimeoutError('simulated lost response after commit')
                if self.partial_response:
                    out['errors']=[{'message':'partial ambiguous outcome'}]
                return out
        raise AssertionError('unexpected GraphQL operation')


def store(fake, *, policy=POLICY, clock=lambda:NOW, genesis_oid=GENESIS, branch=BRANCH):
    return GitHubBudgetStore(fake, repository=REPO, branch=branch, genesis_oid=genesis_oid, policy=policy, clock=clock)


class BudgetTests(unittest.TestCase):
    def test_explicit_canonical_genesis_and_audit(self):
        fake = FakeGitHub(); a = store(fake).audit()
        self.assertEqual((a.head_oid,a.cap_nano_usd,a.reserved_nano_usd,a.remaining_nano_usd,a.claim_count), (GENESIS,100,0,100,0))
        self.assertEqual(a.nonces,()); self.assertEqual(fake.mutations,0)
        self.assertEqual(json.loads(genesis_payload(POLICY))['claims'],[])

    def test_restart_and_global_cap_and_nonce_replay(self):
        fake = FakeGitHub()
        self.assertTrue(store(fake).claim_once(make_record('one', 60)))
        self.assertFalse(store(fake).claim_once(make_record('one', 1+1)))
        self.assertFalse(store(fake).claim_once(make_record('two', 41)))
        self.assertTrue(store(fake).claim_once(make_record('three', 40)))
        a=store(fake).audit()
        self.assertEqual((a.reserved_nano_usd,a.remaining_nano_usd,a.nonces,a.claim_digests),
                         (100,0,('one','three'),(make_record('one',60).intent.digest,make_record('three',40).intent.digest)))
        self.assertEqual(fake.mutations,2)

    def _contenders(self, records):
        fake=FakeGitHub(); fake.barrier=Barrier(len(records))
        def attempt(record):
            try:
                return store(fake).claim_once(record)
            except ClaimRejected:
                return False
        with ThreadPoolExecutor(max_workers=len(records)) as pool:
            result=list(pool.map(attempt, records))
        self.assertEqual(result.count(True),1); self.assertEqual(fake.mutations,len(records))
        self.assertEqual(store(fake).audit().claim_count,1)
        return fake

    def test_concurrent_distinct_nonce_stale_head(self):
        fake=self._contenders([make_record('first',60),make_record('second',60),make_record('third',60)])
        self.assertEqual(store(fake).audit().reserved_nano_usd,60)

    def test_concurrent_same_nonce_single_winner_even_identical_intent(self):
        fake=self._contenders([make_record('same',50) for _ in range(8)])
        self.assertEqual(store(fake).audit().nonces,('same',))

    def test_lost_response_spends_reservation_and_never_grants_receipt(self):
        fake=FakeGitHub(); fake.lost_response=True; ledger=store(fake)
        with self.assertRaises(ClaimRejected): ledger.claim_once(make_record('lost'))
        self.assertEqual(fake.mutations,1)
        with self.assertRaises(ClaimRejected): ledger.claim_once(make_record('lost'))
        self.assertFalse(store(fake).claim_once(make_record('lost')))
        self.assertEqual(store(fake).audit().reserved_nano_usd,30)
        self.assertEqual(fake.mutations,1)

    def test_partial_or_mismatched_response_denies_but_audit_retains_spend(self):
        for flag in ('partial_response','bad_mutation_id'):
            with self.subTest(flag=flag):
                fake=FakeGitHub(); setattr(fake,flag,True)
                with self.assertRaises(ClaimRejected): store(fake).claim_once(make_record())
                self.assertEqual(store(fake).audit().reserved_nano_usd,30)
                self.assertEqual(fake.mutations,1)

    def test_mismatched_commit_parent_denies(self):
        fake=FakeGitHub(); self.assertTrue(store(fake).claim_once(make_record('one')))
        fake.bad_parent_result=True
        with self.assertRaises(ClaimRejected): store(fake).claim_once(make_record('two'))
        self.assertEqual(store(fake).audit().reserved_nano_usd,60)

    def test_wrong_namespace_cap_and_wrong_genesis_are_not_reinitialized(self):
        fake=FakeGitHub()
        for kw in ({'policy':replace(POLICY,cap_nano_usd=101)},{'policy':replace(POLICY,namespace='other')},{'genesis_oid':'f'*40}):
            with self.subTest(kw=kw),self.assertRaises(ClaimRejected): store(fake,**kw).claim_once(make_record())
        self.assertEqual(fake.mutations,0)

    def test_missing_ref_or_blob_never_created(self):
        fake=FakeGitHub(); fake.head=None
        with self.assertRaises(ClaimRejected): store(fake).claim_once(make_record())
        fake=FakeGitHub(); fake.commits.clear()
        with self.assertRaises(ClaimRejected): store(fake).claim_once(make_record())
        fake=FakeGitHub(); fake.bad_file=True
        with self.assertRaises(ClaimRejected): store(fake).claim_once(make_record())
        self.assertEqual(fake.mutations,0)

    def test_append_tampering_drops_claim_or_rewrites_history(self):
        fake=FakeGitHub(); self.assertTrue(store(fake).claim_once(make_record()))
        fake.append_direct(genesis_payload(POLICY))
        with self.assertRaises(ClaimRejected): store(fake).audit()
        fake=FakeGitHub(); self.assertTrue(store(fake).claim_once(make_record('first')))
        fake.append_direct(fake.commits[fake.head][1])
        with self.assertRaises(ClaimRejected): store(fake).audit()
        fake=FakeGitHub(); self.assertTrue(store(fake).claim_once(make_record('first')))
        self.assertTrue(store(fake).claim_once(make_record('second')))
        raw=json.loads(fake.commits[fake.head][1]); raw['claims'][0]=raw['claims'][1]
        fake.append_direct((json.dumps(raw,sort_keys=True,separators=(',',':'))+'\n').encode())
        with self.assertRaises(ClaimRejected): store(fake).audit()

    def test_noncanonical_snapshot_and_merge_commit_rejected(self):
        fake=FakeGitHub(); fake.commits[GENESIS]=((),genesis_payload(POLICY)+b'\n')
        with self.assertRaises(ClaimRejected): store(fake).audit()
        fake=FakeGitHub(); self.assertTrue(store(fake).claim_once(make_record()))
        fake.append_direct(fake.commits[fake.head][1], parents=(fake.head,GENESIS))
        with self.assertRaises(ClaimRejected): store(fake).audit()

    def test_expired_wrong_identity_bad_digest_and_branch_rejected(self):
        fake=FakeGitHub()
        with self.assertRaises(ClaimRejected): store(fake,clock=lambda:NOW+200).claim_once(make_record())
        with self.assertRaises(ClaimRejected): store(fake).claim_once(replace(make_record(),intent_sha256='0'*64))
        i=replace(make_record().intent,account='other')
        with self.assertRaises(ClaimRejected): store(fake).claim_once(ClaimRecord(i,i.digest,NOW))
        with self.assertRaises(ClaimRejected): store(fake,branch='main')
        self.assertEqual(fake.mutations,0)

    def test_expiry_after_commit_burns_reservation_without_receipt(self):
        fake=FakeGitHub(); ticks=iter([NOW,NOW,NOW+100])
        with self.assertRaises(ClaimRejected): store(fake,clock=lambda:next(ticks)).claim_once(make_record())
        self.assertEqual(store(fake).audit().reserved_nano_usd,30)

    def test_max_claim_count_bounds_history(self):
        policy=replace(POLICY,max_claims=1)
        fake=FakeGitHub(); fake.commits[GENESIS]=((),genesis_payload(policy))
        self.assertTrue(store(fake,policy=policy).claim_once(make_record('first')))
        self.assertFalse(store(fake,policy=policy).claim_once(make_record('second')))
        self.assertEqual(store(fake,policy=policy).audit().claim_count,1)
        self.assertEqual(fake.mutations,1)

    def test_failed_mutation_does_not_repeat_in_process(self):
        fake=FakeGitHub(); fake.reject_mutation=True; ledger=store(fake)
        with self.assertRaises(ClaimRejected): ledger.claim_once(make_record())
        with self.assertRaises(ClaimRejected): ledger.claim_once(make_record())
        self.assertEqual(fake.mutations,1); self.assertEqual(store(fake).audit().claim_count,0)


if __name__ == '__main__':
    unittest.main()
