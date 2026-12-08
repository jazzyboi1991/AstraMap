import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class StarDisplayNameTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        data = json.loads((ROOT / 'data/processed/astronomy/catalog/named_star_catalog_provisional.json').read_text(encoding='utf-8'))
        cls.stars = {r['iau_name']: r for r in data['items']}

    def test_sirius_shows_both_names(self):
        self.assertEqual(self.stars['Sirius']['display_name'], '시리우스 (큰개자리 알파)')

    def test_bayer_number_is_preserved(self):
        self.assertEqual(self.stars['Ainalrami']['bayer_name_ko'], '궁수자리 뉴1')

    def test_already_bayer_name_is_not_repeated(self):
        star = self.stars['Alchiba']
        self.assertEqual(star['display_name'], '까마귀자리 알파 (Alchiba)')

    def test_invalid_bayer_is_not_invented(self):
        self.assertIsNone(self.stars['Maia']['bayer_name_ko'])

    def test_english_name_when_korean_unavailable(self):
        self.assertEqual(self.stars['Toliman']['display_name'], '센타우르스자리 알파 (Toliman)')


if __name__ == '__main__':
    unittest.main()
