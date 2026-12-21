import os,tempfile,unittest
from unittest.mock import patch
import publication_native_canary as c

class TestNativeTokenCanary(unittest.TestCase):
    def test_ref_drift_fails_before_network_mutation(self):
        with patch.object(c,'context'),patch.object(c,'ref',return_value='f'*40),patch.object(c,'gh') as gh,patch.dict(os.environ,{'GITHUB_EVENT_NAME':'push','GITHUB_REF':'refs/heads/'+c.SOURCE}):
            with self.assertRaises(RuntimeError):c.publish()
            gh.assert_not_called()
    def test_dispatch_cannot_write(self):
        with patch.object(c,'context'),patch.object(c,'gh') as gh,patch.dict(os.environ,{'GITHUB_EVENT_NAME':'workflow_dispatch'}):
            with self.assertRaises(RuntimeError):c.publish()
            gh.assert_not_called()
    def test_exact_static_commit(self):
        with tempfile.TemporaryDirectory() as d:
            with patch.object(c,'context'),patch.object(c,'ref',side_effect=[c.BASE,'a'*40]),patch.object(c,'gh',return_value={'data':{'createCommitOnBranch':{'clientMutationId':'native-token-canary-17','ref':{'name':c.DEST,'prefix':'refs/heads/'},'commit':{'oid':'a'*40,'parents':{'totalCount':1,'nodes':[{'oid':c.BASE}]}}}}}) as gh,patch.dict(os.environ,{'GITHUB_EVENT_NAME':'push','GITHUB_REF':'refs/heads/'+c.SOURCE,'GITHUB_RUN_ID':'17','GITHUB_OUTPUT':d+'/output'}):
                c.publish();self.assertEqual(gh.call_count,1)
                import json,base64
                payload=json.loads(gh.call_args.kwargs['body'])['variables']['input'];self.assertEqual(payload['branch'],{'repositoryNameWithOwner':c.REPO,'branchName':c.DEST});self.assertEqual(payload['expectedHeadOid'],c.BASE);self.assertEqual(payload['fileChanges']['additions'],[{'path':c.PATH,'contents':base64.b64encode(c.MARKER).decode()}])
    def test_read_only_recovery_branch_cannot_write(self):
        with patch.object(c,'context'),patch.object(c,'gh') as gh,patch.dict(os.environ,{'GITHUB_EVENT_NAME':'push','GITHUB_REF':'refs/heads/'+c.VERIFY_SOURCE}):
            with self.assertRaises(RuntimeError):c.publish()
            gh.assert_not_called()
