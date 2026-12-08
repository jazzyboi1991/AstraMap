#!/usr/bin/env python3
"""Join the local IAU named-star list to ESA's Gaia DR3/Hipparcos2 crossmatch."""

import csv
import gzip
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/raw/astronomy/gaia_dr3/cross_match/Hipparcos2BestNeighbour.csv.gz"
CATALOG = ROOT / "data/processed/astronomy/catalog/named_star_catalog_provisional.json"
OUTPUT = ROOT / "data/processed/astronomy/catalog/gaia_dr3_hipparcos2_best_neighbour.csv"


def main():
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    by_hip = {}
    with gzip.open(SOURCE, "rt", encoding="utf-8", newline="") as handle:
        for match in csv.DictReader(handle):
            by_hip.setdefault(int(match["original_ext_source_id"]), []).append(match)

    fields = [
        "catalog_id", "iau_name", "hip", "gaia_dr3_source_id",
        "angular_distance_arcsec", "number_of_neighbours", "xm_flag",
        "match_status",
    ]
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields)
        writer.writeheader()
        for item in catalog["items"]:
            hip = item.get("hip")
            matches = by_hip.get(hip, []) if hip is not None else []
            if not matches:
                writer.writerow({
                    "catalog_id": item["id"],
                    "iau_name": item["iau_name"],
                    "hip": hip or "",
                    "match_status": "no_best_neighbour",
                })
                continue
            for match in matches:
                writer.writerow({
                    "catalog_id": item["id"],
                    "iau_name": item["iau_name"],
                    "hip": hip,
                    "gaia_dr3_source_id": match["source_id"],
                    "angular_distance_arcsec": match["angular_distance"],
                    "number_of_neighbours": match["number_of_neighbours"],
                    "xm_flag": match["xm_flag"],
                    "match_status": "best_neighbour_candidate",
                })

    print(f"Wrote {OUTPUT}")


if __name__ == "__main__":
    main()
