#!/usr/bin/env python3
"""Assemble the current astronomy data into a platform-neutral dev bundle.

This deliberately does not approve redistribution. Every build is tagged as
development-only until the rights review manifest is approved separately.
"""

import argparse
import hashlib
import json
import shutil
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEST_DEFAULT = ROOT / "data/processed/mobile_bundle_v1"

FILES = [
    ("data/processed/astronomy/catalog/star_atlas_v1.json.gz", "stars/star_atlas_v1.json.gz",
     "ESA Hipparcos and Gaia measurements; ESA archive terms apply where sourced there; rights review and any commercial authorization remain pending."),
    ("data/processed/astronomy/catalog/star_encyclopedia_v1.json.gz", "stars/star_encyclopedia_v1.json.gz",
     "Mixed-source records include ESA astrometry, IAU names, Wikidata labels, and Korean names; see the rights register for component-level conditions."),
    ("data/processed/astronomy/catalog/star_search_index_provisional.json", "stars/star_search_index.json",
     "Derived from provisional named-star catalog; inherits source conditions of the included names and labels."),
    ("data/processed/astronomy/catalog/special_star_search.json", "stars/special_star_search.json",
     "Mixed-source supplemental names and identifiers; see the rights register."),
    ("data/processed/astronomy/catalog/encyclopedia_content_v1.json", "encyclopedia/content_v1.json",
     "Mixed-source text and attributes; see the rights register. Do not treat as cleared for public redistribution."),
    ("data/processed/astronomy/assets/constellation_icons_v1.json", "assets/constellation_icons_v1.json",
     "Adapted Stellarium line data; CC BY-SA 4.0 and Free Art License notices and applicable ShareAlike terms must accompany distribution."),
    ("data/processed/astronomy/assets/ASSET_ATTRIBUTION.md", "licenses/ASSET_ATTRIBUTION.md",
     "Attribution and license notice for visual assets."),
    ("data/processed/astronomy/catalog/README.md", "licenses/ASTRONOMY_CATALOG_SOURCES.md",
     "Source and scope notes for astronomy catalogs."),
    ("data/processed/astronomy/catalog/ENCYCLOPEDIA_CONTENT.md", "licenses/ENCYCLOPEDIA_CONTENT_SOURCES.md",
     "Source and scope notes for encyclopedia content."),
    ("data/processed/astronomy/catalog/NAMED_STAR_CATALOG.md", "licenses/NAMED_STAR_CATALOG_SOURCES.md",
     "Source and scope notes for named-star records."),
    ("data/processed/astronomy/data_rights_review_2026-12-12.md", "licenses/DATA_RIGHTS_AND_DISTRIBUTION.md",
     "Current source-by-source rights review; bundle remains development-only."),
    ("data/processed/astronomy/mobile_bundle_spec.md", "README.md",
     "Bundle schema, rebuild steps, benchmark scope, and release gate."),
]


def sha256(path):
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def build(destination=DEST_DEFAULT):
    destination = Path(destination).resolve()
    destination.mkdir(parents=True, exist_ok=True)
    assets = []
    total_bytes = 0

    for source_rel, bundle_rel, rights_note in FILES:
        source = ROOT / source_rel
        if not source.is_file():
            raise FileNotFoundError(f"Required bundle input is missing: {source_rel}")
        target = destination / bundle_rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
        size = target.stat().st_size
        total_bytes += size
        assets.append({
            "path": bundle_rel,
            "source_path": source_rel,
            "size_bytes": size,
            "sha256": sha256(target),
            "rights_status": "review_required",
            "rights_note": rights_note,
        })

    for source_rel, bundle_prefix in [
        ("data/processed/astronomy/assets/icons", "assets/icons"),
        ("data/processed/astronomy/assets/constellations", "assets/constellations"),
    ]:
        source_dir = ROOT / source_rel
        if not source_dir.is_dir():
            raise FileNotFoundError(f"Required bundle input directory is missing: {source_rel}")
        for source in sorted(source_dir.glob("*.svg")):
            bundle_rel = f"{bundle_prefix}/{source.name}"
            target = destination / bundle_rel
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)
            size = target.stat().st_size
            total_bytes += size
            is_constellation = bundle_prefix.endswith("constellations")
            assets.append({
                "path": bundle_rel,
                "source_path": str(source.relative_to(ROOT)),
                "size_bytes": size,
                "sha256": sha256(target),
                "rights_status": "review_required",
                "rights_note": (
                    "Adapted Stellarium line data; retain credit and comply with CC BY-SA 4.0 / Free Art License."
                    if is_constellation else
                    "Project-created simple SVG icon; project-level license is not yet declared."
                ),
            })

    manifest = {
        "schema_version": 1,
        "bundle_id": "astramap-mobile-data-v1",
        "built_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "distribution_status": "development_only_not_cleared_for_public_or_commercial_release",
        "asset_count": len(assets),
        "total_payload_bytes": total_bytes,
        "search_index_path": "stars/star_search_index.json",
        "named_star_ids_resolve_to": "stars/star_encyclopedia_v1.json.gz",
        "supplemental_target_ids_resolve_to": "stars/special_star_search.json",
        "assets": assets,
    }
    (destination / "bundle_manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEST_DEFAULT)
    args = parser.parse_args()
    manifest = build(args.output)
    print(f"Built {manifest['asset_count']} assets ({manifest['total_payload_bytes']} payload bytes)")
    print(f"Distribution status: {manifest['distribution_status']}")
    print(f"Output: {args.output.resolve()}")


if __name__ == "__main__":
    main()
