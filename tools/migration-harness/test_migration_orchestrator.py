from unittest import TestCase
from migration_orchestrator import plan, reconcile, verify_inventory, visual_queue, lifecycle_queue, OrchestrationRejected

class GlobalOrchestratorTests(TestCase):
    def test_initial_parallel(self):
        self.assertEqual(len(plan([],[],0)['ready']),4)
    def test_after_independent_work_budget_stops(self):
        completed=['scope-and-coverage','visual-proof-inventory','lifecycle-proof-inventory','lint-proof-reconciliation','release-proof-reconciliation']
        p=plan(completed,[],0);self.assertEqual(p['ready'],[]);self.assertEqual(set(p['blocked'].values()),{'claim_limit_exhausted'})
        self.assertEqual(set(plan(completed,[],4)['blocked'].values()),{'exact_reviewed_lot_plan_required'})
    def test_failed_never_retried_or_released(self):
        p=plan([],['scope-and-coverage'],10);self.assertNotIn('scope-and-coverage',p['ready']);self.assertIn('release-proof-reconciliation',p['blocked'])
    def test_diagnostics_never_authorize_conversion(self):
        names=('plan','control','harness','coverage_diagnostic','isolated_rule_coverage','final_partition_coverage','visual_backlog','lifecycle_backlog','lint_audit')
        inv={n:[] for n in ('invalidCurrent','absentRegistry','staleRegistry','staleSelection','missingSelection','missingMeasurement','incompleteMeasurement','otherProof','selectedForReview','supplementalSelection')}; inv.update(ok=True,coverageReportChecked=True)
        visual=visual_queue({'catalogue_rows':1,'full_gate':'open','rows':[{'entry_id':'sample'}]})
        life=lifecycle_queue({'version':1,'occurrences':[{'id':'a'*64}]})
        result=reconcile(dict.fromkeys(names,'success'),inv,visual,life,0);self.assertFalse(result['production_migration_allowed']);self.assertEqual(result['gates']['G1']['status'],'open')
    def test_malformed_rejected(self):
        with self.assertRaises(OrchestrationRejected): verify_inventory({'ok':True})
        with self.assertRaises(OrchestrationRejected): plan([],[], -1)
        with self.assertRaises(OrchestrationRejected): visual_queue({'catalogue_rows':1,'full_gate':'open','rows':[]})
