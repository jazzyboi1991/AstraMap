#!/usr/bin/env python3
"""Join named stars, Hipparcos matches, and Gaia DR3 measurements for review."""

import csv
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAPPING = ROOT / "data/processed/astronomy/catalog/gaia_dr3_hipparcos2_best_neighbour.csv"
MEASUREMENTS = ROOT / "data/raw/astronomy/gaia_dr3/source_measurements.csv"
OUTPUT = ROOT / "data/processed/astronomy/catalog/gaia_dr3_named_star_review.csv"
MEASURE_COLUMNS = [
    "ra", "dec", "ra_error", "dec_error", "parallax", "parallax_error",
    "pmra", "pmra_error", "pmdec", "pmdec_error", "radial_velocity",
    "radial_velocity_error", "phot_g_mean_mag", "phot_bp_mean_mag",
    "phot_rp_mean_mag", "astrometric_params_solved", "duplicated_source", "ruwe",
]


def main():
    with MAPPING.open(encoding="utf-8", newline="") as handle:
        mapping_rows = list(csv.DictReader(handle))
    with MEASUREMENTS.open(encoding="utf-8", newline="") as handle:
        measurements = {row["source_id"]: row for row in csv.DictReader(handle)}

    fields = ["catalog_id", "iau_name", "hip", "gaia_dr3_source_id",
              "gaia_candidate_match", "gaia_measurement_review", "component_identity"] + MEASURE_COLUMNS
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields)
        writer.writeheader()
        for match in mapping_rows:
            source_id = match["gaia_dr3_source_id"]
            row = {key: "" for key in fields}
            row.update({
                "catalog_id": match["catalog_id"],
                "iau_name": match["iau_name"],
                "hip": match["hip"],
                "gaia_dr3_source_id": source_id,
                "component_identity": "unverified",
            })
            measurement = measurements.get(source_id)
            if measurement is None:
                row["gaia_candidate_match"] = match["match_status"]
                row["gaia_measurement_review"] = (
                    "no_hip_identifier" if not match["hip"] else "no_best_neighbour"
                )
            else:
                row["gaia_candidate_match"] = "best_neighbour_candidate"
                row.update({column: measurement.get(column, "") for column in MEASURE_COLUMNS})
                solution = int(measurement["astrometric_params_solved"] or 0)
                ruwe = float(measurement["ruwe"]) if measurement["ruwe"] else None
                duplicated = measurement["duplicated_source"] == "True"
                if solution == 3:
                    review = "position_only_no_proper_motion"
                elif solution not in (31, 95) or duplicated or ruwe is None or ruwe > 1.4:
                    review = "astrometry_quality_review"
                else:
                    review = "quality_screen_candidate_component_unverified"
                row["gaia_measurement_review"] = review
            writer.writerow(row)
    print(f"Wrote {OUTPUT}")


if __name__ == "__main__":
    main()
