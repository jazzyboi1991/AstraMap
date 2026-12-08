import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class NamedStarCatalogTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = ROOT / 'data/processed/astronomy/catalog/named_star_catalog_provisional.json'
        cls.items = json.loads(path.read_text(encoding='utf8'))['items']

    def test_excludes_source_header(self):
        self.assertNotIn('proper names', {x['iau_name'] for x in self.items})

    def test_updated_names_present(self):
        self.assertTrue({'Almabid', 'Alsaaid', 'Guanna', 'Khiba', 'Heka', 'Alkalban', 'Aladud'} <= {x['iau_name'] for x in self.items})


if __name__ == '__main__':
    unittest.main()
