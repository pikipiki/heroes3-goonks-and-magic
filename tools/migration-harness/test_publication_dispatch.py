import unittest
from publication_dispatch import dispatch,DispatchBlocked,WORKFLOW,REPO
class DispatchTests(unittest.TestCase):
    def setUp(self):
        self.policy={'repository':REPO,'workflow':WORKFLOW,'ref':'quality/successor','max_cycles':8};self.plan={'revision':'1'*40,'proof_sha256':'2'*64,'cycle':2,'next_task':'generic-test','qualified':True,'budget_reserved':True};self.claims=set();self.sends=[];self.registered=True;self.head='1'*40;self.auth=True;self.response=204
    def claim(self,i):
        if i in self.claims:return False
        self.claims.add(i);return True
    def send(self,path,payload):self.sends.append((path,payload));return self.response
    def run_dispatch(self):return dispatch(self.policy,self.plan,authenticate=lambda p:self.auth,default_workflows=lambda:['.github/workflows/'+WORKFLOW] if self.registered else [],read_ref=lambda r:self.head,claim=self.claim,send=self.send)
    def test_exact_endpoint_and_payload(self):
        r=self.run_dispatch();self.assertEqual(r['status'],'accepted_unverified');self.assertEqual(self.sends[0][0],f'/repos/{REPO}/actions/workflows/{WORKFLOW}/dispatches');self.assertEqual(self.sends[0][1]['inputs']['intent_id'],r['intent_id']);self.assertFalse(r['gate_closed'])
    def test_no_default_registration(self):
        self.registered=False
        with self.assertRaises(DispatchBlocked):self.run_dispatch()
        self.assertFalse(self.claims);self.assertFalse(self.sends)
    def test_no_deployment_target(self):
        self.policy['workflow']='pages.yml'
        with self.assertRaises(DispatchBlocked):self.run_dispatch()
        self.assertFalse(self.sends)
    def test_failed_or_unfunded_predecessor(self):
        self.plan['budget_reserved']=False
        with self.assertRaises(DispatchBlocked):self.run_dispatch()
        self.assertFalse(self.sends)
    def test_head_moved(self):
        self.head='3'*40
        with self.assertRaises(DispatchBlocked):self.run_dispatch()
        self.assertFalse(self.sends)
    def test_ambiguous_never_retry(self):
        self.response=500
        with self.assertRaises(DispatchBlocked):self.run_dispatch()
        with self.assertRaises(DispatchBlocked):self.run_dispatch()
        self.assertEqual(len(self.sends),1)
    def test_cycle_bound(self):
        self.plan['cycle']=8
        with self.assertRaises(DispatchBlocked):self.run_dispatch()
        self.assertFalse(self.sends)
