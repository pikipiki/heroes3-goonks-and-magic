import tempfile,unittest
from pathlib import Path
from durable_orchestrator import SQLiteCheckpoint,run
from plan_engine import digest,PlanRejected

R='a'*40
P={'version':1,'tasks':[{'id':i,'needs':n,'adapter':'fixture','resource':i} for i,n in [('one',[]),('two',[]),('three',['one','two'])]]}

class DurableTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
        self.path=Path(self.tmp.name)/'state.db';self.s=SQLiteCheckpoint.provision(self.path,P,R)
        self.calls=[];self.results={};self.events=[]
    def build(self,task,revision,profile,deps):
        return {'revision':revision,'profile':profile,'deps':sorted(deps),'scope':task['id']}
    def work(self,intent):
        self.calls.append(intent['task']);self.results[intent['id']]={'intent':intent['id'],'status':'qualified'};return self.results[intent['id']]
    def auth(self,intent,report):
        if report['intent']!=intent['id']:raise ValueError('bad identity')
        return {'revision':R,'profile':digest(P),'status':report['status'],'proof_sha256':digest(report)}
    def drive(self,**kw):
        args=dict(builders={'fixture':self.build},workers={'fixture':self.work},authenticate=self.auth,recover=lambda i:self.results.get(i['id']),emit=self.events.append);args.update(kw)
        return run(P,R,self.s,**args)
    def test_autonomous_two_waves_and_resume(self):
        self.assertEqual(self.drive(),'complete');self.assertEqual(self.calls[-1],'three');self.assertEqual(set(self.calls),{'one','two','three'})
        self.s=SQLiteCheckpoint(self.path);self.assertEqual(self.drive(),'complete');self.assertEqual(len(self.calls),3)
    def test_ambiguous_never_replayed_and_recovered(self):
        def lost(intent):
            self.work(intent);raise OSError('lost receipt')
        self.assertEqual(self.drive(workers={'fixture':lost}),'unresolved_intents')
        self.assertEqual(self.drive(recover=lambda i:None),'unresolved_intents');self.assertEqual(len(self.calls),2)
        self.assertEqual(self.drive(),'complete');self.assertEqual(self.calls[-1],'three')
    def test_failed_proof_blocks_dependents(self):
        def fail(intent):return {'intent':intent['id'],'status':'failed'}
        self.assertEqual(self.drive(workers={'fixture':fail}),'blocked')
        self.assertNotIn('three',self.s.read()[1]['entries'])
    def test_bad_proof_never_promoted(self):
        self.assertEqual(self.drive(workers={'fixture':lambda i:{'intent':'wrong','status':'qualified'}}),'unresolved_intents')
        self.assertNotIn('three',self.s.read()[1]['entries'])
    def test_limit_and_stale(self):
        self.assertEqual(self.drive(max_waves=1),'wave_limit');self.assertEqual(self.drive(max_waves=2),'complete')
        with self.assertRaises((PlanRejected,FileExistsError)):SQLiteCheckpoint.provision(self.path,P,R)
    def test_compare_and_swap(self):
        seq,state=self.s.read();self.assertTrue(self.s.cas(seq,state));self.assertFalse(self.s.cas(seq,state))

if __name__=='__main__':unittest.main()
