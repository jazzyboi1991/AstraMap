import unittest
from build_bayer_label_evidence import resolve


class BayerLabelEvidenceTests(unittest.TestCase):
    def test_ambiguous_designation_never_promoted(self):
        self.assertEqual(resolve(['one', 'two'], [('Q1', '이름')]), 'ambiguous_iau_designation')

    def test_multiple_wikidata_items_never_promoted(self):
        self.assertEqual(resolve(['one'], [('Q1', '이름'), ('Q2', '이름')]), 'ambiguous_wikidata_item')

    def test_conflicting_labels_never_promoted(self):
        self.assertEqual(resolve(['one'], [('Q1', '이름'), ('Q1', '다른 이름')]), 'ambiguous_korean_label')

    def test_unique_label(self):
        self.assertEqual(resolve(['one'], [('Q1', '이름')]), 'unique_bayer_label')


if __name__ == '__main__':
    unittest.main()
