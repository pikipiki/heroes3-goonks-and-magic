import json,unittest
from diagnostic_plan import derive,sha
from plan_engine import PlanRejected
R='a'*40;H='b'*64
enc=lambda v:json.dumps(v).encode()
class Tests(unittest.TestCase):
    def fixture(self):
        path='/tmp/x.mjs';m={k:{'total':1,'covered':0} for k in ('lines','statements','functions','branches')};b=[{'id':'0','counts':[0],'locations':[]}];raw=enc({path:{'s':{'0':0},'f':{'0':0},'b':{'0':[0]},'branchMap':{'0':{'locations':[]}}}});summary=enc({path:m});d={'revision':R,'raw_sha256':sha(raw),'summary_sha256':sha(summary),'gate_closed':False,'files':{'x.mjs':{'source_sha256':H,'metrics':m,'uncovered_branches':b}}};return d,raw,summary
    def test_exact_native_drafts(self):
        d,r,s=self.fixture();out=derive(R,enc(d),r,s,source_hashes={'x.mjs':H});self.assertEqual(len(out),1);self.assertFalse(out[0]['dispatch_allowed']);self.assertEqual(out[0]['gaps']['branches'],1)
    def test_tampering(self):
        d,r,s=self.fixture()
        for revision,source,raw in [('c'*40,H,r),(R,'d'*64,r),(R,H,r+b' ')]:
            with self.assertRaises(PlanRejected):derive(revision,enc(d),raw,s,source_hashes={'x.mjs':source})
    def test_fabricated_count(self):
        d,r,s=self.fixture();d['files']['x.mjs']['metrics']['branches']['covered']=1;s=enc({'/tmp/x.mjs':d['files']['x.mjs']['metrics']});d['summary_sha256']=sha(s)
        with self.assertRaises(PlanRejected):derive(R,enc(d),r,s,source_hashes={'x.mjs':H})
