import unittest
from datetime import datetime, timezone

from sky_positions import SkyCalculator


class SkyPositionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.calculator = SkyCalculator()
        cls.time = datetime(2026, 6, 21, 3, 0, tzinfo=timezone.utc)

    def test_sun_changes_with_observer_location(self):
        cheongju = self.calculator.solar_system('sun', 36.64, 127.49, self.time)
        equator = self.calculator.solar_system('sun', 0, 127.49, self.time)
        self.assertGreater(abs(equator['altitude_deg'] - cheongju['altitude_deg']), 5)
        self.assertTrue(0 <= cheongju['azimuth_deg'] < 360)

    def test_sirius_location_changes(self):
        a = self.calculator.star(32349, 36.64, 127.49, self.time)
        b = self.calculator.star(32349, 10.0, 127.49, self.time)
        self.assertGreater(abs(a['altitude_deg'] - b['altitude_deg']), 10)

    def test_rejects_invalid_location_and_naive_datetime(self):
        with self.assertRaises(ValueError):
            self.calculator.solar_system('sun', 91, 127, self.time)
        with self.assertRaises(ValueError):
            self.calculator.solar_system('sun', 36, 127, datetime(2026, 1, 1))

    def test_mars_is_identified_as_barycenter(self):
        r = self.calculator.solar_system('mars', 36.64, 127.49, self.time)
        self.assertEqual(r['target_kind'], 'planetary_system_barycenter')

    def test_missing_star_coordinate_rejected(self):
        with self.assertRaises(ValueError):
            self.calculator.star(55203, 36.64, 127.49, self.time)


if __name__ == '__main__':
    unittest.main()
