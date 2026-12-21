import json
import unittest
from copy import deepcopy
from native_partition_reconcile import reconcile_empty, sha

class NativePartitionTests(unittest.TestCase):
    def setUp(self):
        self.relative='config.mjs'; self.old='/checkout/config.mjs'; self.new='/fixture/config.mjs'
        self.empty={'path':self.old,'statementMap':{},'fnMap':{},'branchMap':{},'s':{},'f':{},'b':{}}
        self.global_data={self.old:self.empty,'/checkout/unrelated.mjs':{'untouched':True}}
        self.native={'path':self.new,'statementMap':{'0':{'start':{'line':1}}},'fnMap':{},
                     'branchMap':{'0':{'locations':[{}]}},'s':{'0':1},'f':{},'b':{'0':[1]}}
        self.metrics={k:{'total':n,'covered':n,'skipped':0,'pct':100} for k,n in [('lines',1),('statements',1),('functions',0),('branches',1)]}
    def run_reconcile(self, *, change=None, run=1, revision='rev', hash_value='hash'):
        raw=json.dumps({self.new:self.native}).encode(); summary=json.dumps({self.new:self.metrics,'total':{**self.metrics,'branchesTrue':{'total':0,'covered':0,'skipped':0,'pct':'Unknown'}}}).encode()
        proof={'revision':revision,'run':run,'path':self.relative,'source_sha256':hash_value,'gate_closed':False,
               'raw_sha256':sha(raw),'summary_sha256':sha(summary),'metrics':self.metrics}
        if change: change(proof)
        return reconcile_empty(json.dumps(self.global_data).encode(),'rev',1,{self.relative:{'proof':proof,'raw':raw,'summary':summary}},{self.relative:'hash'})
    def test_exact_empty_map_only(self):
        out,audit=self.run_reconcile(); self.assertEqual(out[self.old],{**self.native,'path':self.old});self.assertEqual(out['/checkout/unrelated.mjs'],{'untouched':True});self.assertFalse(audit['gate_closed'])
    def test_reject_incomplete_nonempty_global(self):
        self.empty['s']={'0':0}
        with self.assertRaisesRegex(ValueError,'nonempty'):self.run_reconcile()
    def test_reject_wrong_run(self):
        with self.assertRaisesRegex(ValueError,'provenance'):self.run_reconcile(run=2)
    def test_reject_changed_source(self):
        with self.assertRaisesRegex(ValueError,'provenance'):self.run_reconcile(hash_value='drift')
    def test_reject_wrong_digest(self):
        with self.assertRaisesRegex(ValueError,'digest'):self.run_reconcile(change=lambda p:p.update(raw_sha256='wrong'))
    def test_reject_zero_branch(self):
        self.native['b']['0']=[0]
        with self.assertRaisesRegex(ValueError,'branch'):self.run_reconcile()
    def test_reject_wrong_summary(self):
        self.metrics['statements']['total']=2
        with self.assertRaisesRegex(ValueError,'summary'):self.run_reconcile()
    def test_reject_ambiguous_path(self):
        self.global_data['/other/config.mjs']=deepcopy(self.empty)
        with self.assertRaisesRegex(ValueError,'ambiguous'):self.run_reconcile()
