import json
import unittest
from pathlib import Path

from build_star_search_index import build_index, normalize

ROOT = Path(__file__).resolve().parents[1]


class StarSearchIndexTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = ROOT / 'data/processed/astronomy/catalog/named_star_catalog_provisional.json'
        cls.catalog = json.loads(path.read_text(encoding='utf-8'))['items']
        cls.index = build_index(cls.catalog)

    def test_korean_normalization_and_alias(self):
        self.assertEqual(normalize('  베텔게우스 '), '베텔게우스')
        self.assertEqual({x['id'] for x in self.index[normalize('베텔게우스')]}, {'iau:Betelgeuse'})

    def test_shared_hip_keeps_both_entries(self):
        self.assertEqual({x['id'] for x in self.index[normalize('HIP 72105')]}, {'iau:Izar', 'iau:Pulcherrima'})

    def test_bayer_search_preserves_multiple_components(self):
        ids = {x['id'] for x in self.index[normalize('센타우르스자리 알파')]}
        self.assertTrue({'iau:Rigil Kentaurus', 'iau:Toliman'} <= ids)

    def test_unreviewed_candidates_do_not_enter_search(self):
        matches = self.index.get(normalize('아카마르'), [])
        self.assertNotIn('iau:Acamar', {x['id'] for x in matches})

    def test_wikidata_bayer_matched_label_can_be_used_as_secondary_name(self):
        self.assertIn('iau:Acamar', {x['id'] for x in self.index.get(normalize('아카마'), [])})

    def test_bayer_lookup_finds_star_with_bayer_english_label(self):
        self.assertIn('iau:Adhara', {x['id'] for x in self.index.get(normalize('아다라'), [])})

    def test_flamsteed_identifier_can_find_korean_label(self):
        self.assertIn('iau:Maia', {x['id'] for x in self.index.get(normalize('마이아'), [])})

    def test_double_double_returns_both_systems(self):
        special = json.loads((ROOT / 'data/processed/astronomy/catalog/special_star_search.json').read_text(encoding='utf-8'))
        index = build_index(self.catalog, special['aliases'])
        self.assertEqual({x['id'] for x in index[normalize('더블더블')]}, {'hip:91919', 'hip:91926'})

    def test_pulsar_and_ambiguous_star_aliases(self):
        special = json.loads((ROOT / 'data/processed/astronomy/catalog/special_star_search.json').read_text(encoding='utf-8'))
        index = build_index(self.catalog, special['aliases'])
        self.assertIn('iau:Geminga', {x['id'] for x in index[normalize('게밍가')]})
        self.assertEqual({x['id'] for x in index[normalize('그라피아스')]}, {'hip:78727', 'hip:78820'})

    def test_teegarden_has_non_hip_target(self):
        special = json.loads((ROOT / 'data/processed/astronomy/catalog/special_star_search.json').read_text(encoding='utf-8'))
        index = build_index(self.catalog, special['aliases'])
        self.assertEqual({x['id'] for x in index[normalize('티가든 별')]}, {'simbad:Teegarden'})

    def test_disputed_component_is_explicit(self):
        special = json.loads((ROOT / 'data/processed/astronomy/catalog/special_star_search.json').read_text(encoding='utf-8'))
        index = build_index(self.catalog, special['aliases'])
        matches = index[normalize('메사르팀')]
        self.assertEqual({x['id'] for x in matches}, {'iau:Mesarthim'})
        self.assertTrue(all(x['scope'] == 'name_only_component_disputed' for x in matches))

    def test_asterism_and_star_are_distinct(self):
        special = json.loads((ROOT / 'data/processed/astronomy/catalog/special_star_search.json').read_text(encoding='utf-8'))
        index = build_index(self.catalog, special['aliases'])
        self.assertEqual({x['id'] for x in index[normalize('나말와리드')]}, {'asterism:al_naama_al_warida', 'hip:89642'})

    def test_all_previously_unmatched_rows_are_searchable(self):
        special = json.loads((ROOT / 'data/processed/astronomy/catalog/special_star_search.json').read_text(encoding='utf-8'))
        index = build_index(self.catalog, special['aliases'])
        self.assertEqual(len(special['decisions']), 22)
        for decision in special['decisions']:
            self.assertNotEqual(decision['status'], 'deferred')
            for term in (decision['source_name'], decision['korean_candidate']):
                found = {entry['id'] for entry in index[normalize(term)]}
                self.assertTrue(set(decision['target_ids']) <= found, term)

    def test_official_conflict_candidate_is_excluded_but_seed_is_included(self):
        self.assertIn('iau:Bellatrix', {x['id'] for x in self.index[normalize('벨라트릭스별')]})
        self.assertNotIn('iau:Bellatrix', {x['id'] for x in self.index.get(normalize('벨라트릭스'), [])})


if __name__ == '__main__':
    unittest.main()
