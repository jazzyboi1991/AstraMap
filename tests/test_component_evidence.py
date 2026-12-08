import unittest
from build_component_evidence import classify


class ComponentEvidenceTests(unittest.TestCase):
    def test_subcomponent_not_misrepresented_as_same_measurement(self):
        r = classify('HR 2891', 'HR 2891', 'Aa', '07346+3153', '07346+3153', 'AB')
        self.assertEqual(r['name_component_status'], 'historical_explicit')
        self.assertEqual(r['system_id_check'], 'match')
        self.assertEqual(r['measurement_component_status'], 'not_verified')

    def test_absent_component_is_not_a(self):
        r = classify('HR 1', 'HR 1', '-', '', '', '')
        self.assertEqual(r['name_component_status'], 'not_specified')

    def test_conflicting_designations_do_not_promote_component(self):
        r = classify('* alf Cru', 'HR 4730', 'Aa', '12266-6306', '12266-6306', 'AB')
        self.assertEqual(r['name_component_status'], 'identifier_mismatch_review')

    def test_large_coordinate_discrepancy_blocks_component_claim(self):
        r = classify('HR 1', 'HR 1', 'A', '', '', '', separation_arcsec=30.0)
        self.assertEqual(r['name_component_status'], 'coordinate_disagreement_review')

    def test_different_designations_require_three_corroborating_fields(self):
        r = classify('* alf Cru', 'HR 4730', 'Aa', '12266-6306', '12266-6306', 'AB', separation_arcsec=0.1, bayer_same=True)
        self.assertEqual(r['name_component_status'], 'historical_corroborated_alternative_identifier')
        self.assertEqual(r['measurement_component_status'], 'not_verified')


if __name__ == '__main__':
    unittest.main()
