import csv
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import build_gaia_dr3_star_review as review_builder


class GaiaReviewTests(unittest.TestCase):
    def test_only_full_astrometric_solutions_can_be_quality_candidates(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            mapping = root / "mapping.csv"
            measurements = root / "measurements.csv"
            output = root / "review.csv"

            with mapping.open("w", encoding="utf-8", newline="") as handle:
                writer = csv.DictWriter(handle, fieldnames=[
                    "catalog_id", "iau_name", "hip", "gaia_dr3_source_id", "match_status",
                ])
                writer.writeheader()
                for source_id in ("3", "31", "95", "33"):
                    writer.writerow({
                        "catalog_id": f"iau:{source_id}", "iau_name": f"Star {source_id}",
                        "hip": source_id, "gaia_dr3_source_id": source_id,
                        "match_status": "best_neighbour_candidate",
                    })

            with measurements.open("w", encoding="utf-8", newline="") as handle:
                writer = csv.DictWriter(handle, fieldnames=[
                    "source_id", "astrometric_params_solved", "ruwe", "duplicated_source",
                ])
                writer.writeheader()
                for source_id in ("3", "31", "95", "33"):
                    writer.writerow({
                        "source_id": source_id, "astrometric_params_solved": source_id,
                        "ruwe": "1.0", "duplicated_source": "False",
                    })

            with patch.multiple(
                review_builder, MAPPING=mapping, MEASUREMENTS=measurements, OUTPUT=output,
            ):
                review_builder.main()

            with output.open(encoding="utf-8", newline="") as handle:
                rows = {row["gaia_dr3_source_id"]: row["gaia_measurement_review"]
                        for row in csv.DictReader(handle)}

        self.assertEqual(rows["3"], "position_only_no_proper_motion")
        self.assertEqual(rows["31"], "quality_screen_candidate_component_unverified")
        self.assertEqual(rows["95"], "quality_screen_candidate_component_unverified")
        self.assertEqual(rows["33"], "astrometry_quality_review")


if __name__ == "__main__":
    unittest.main()
