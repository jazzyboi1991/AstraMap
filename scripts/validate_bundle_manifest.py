#!/usr/bin/env python3
"""Validate redistribution approvals at the future mobile-bundle boundary.

Development catalog builders intentionally do not call this validator. Invoke it
from the app-bundle assembly step before copying any data into an app artifact.
"""

import argparse
import json
import sys
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]


class ManifestError(ValueError):
    """Raised when a bundle manifest is incomplete or not explicitly approved."""


def _require(condition, message):
    if not condition:
        raise ManifestError(message)


def _validate_evidence_path(value, *, root, label):
    _require(isinstance(value, str) and value.strip(), f"{label}: evidence_path is required")
    candidate = (root / value).resolve()
    try:
        candidate.relative_to(root.resolve())
    except ValueError as exc:
        raise ManifestError(f"{label}: evidence_path escapes repository root") from exc
    _require(candidate.is_file(), f"{label}: evidence file does not exist: {value}")


def validate_manifest(manifest, *, root=ROOT):
    """Raise ManifestError unless every bundled asset has verified approval."""
    _require(isinstance(manifest, dict), "manifest must be a JSON object")
    _require(manifest.get("schema_version") == 1, "schema_version must be 1")
    assets = manifest.get("assets")
    _require(isinstance(assets, list) and assets, "assets must be a non-empty array")
    seen_ids = set()

    for index, asset in enumerate(assets):
        label = f"assets[{index}]"
        _require(isinstance(asset, dict), f"{label} must be an object")
        asset_id = asset.get("id")
        _require(isinstance(asset_id, str) and asset_id.strip(), f"{label}: id is required")
        _require(asset_id not in seen_ids, f"{label}: duplicate id {asset_id!r}")
        seen_ids.add(asset_id)

        _require(asset.get("status") == "approved", f"{label} ({asset_id}): status must be approved")
        source_urls = asset.get("source_urls")
        _require(isinstance(source_urls, list) and source_urls,
                 f"{label} ({asset_id}): source_urls must be a non-empty array")
        for url in source_urls:
            parsed = urlparse(url) if isinstance(url, str) else None
            _require(parsed is not None and parsed.scheme in ("http", "https") and parsed.netloc,
                     f"{label} ({asset_id}): invalid source URL {url!r}")

        _validate_evidence_path(asset.get("evidence_path"), root=root,
                                label=f"{label} ({asset_id})")
        _require(asset.get("bundle_included") is True,
                 f"{label} ({asset_id}): bundle_included must be true")
        _require(asset.get("redistribution_allowed") is True,
                 f"{label} ({asset_id}): redistribution_allowed must be true")

        attribution = asset.get("attribution")
        _require(isinstance(attribution, dict), f"{label} ({asset_id}): attribution object is required")
        required = attribution.get("required")
        _require(type(required) is bool, f"{label} ({asset_id}): attribution.required must be boolean")
        if required:
            text = attribution.get("text")
            _require(isinstance(text, str) and text.strip(),
                     f"{label} ({asset_id}): required attribution text is missing")

        conditions = asset.get("conditions")
        _require(isinstance(conditions, list), f"{label} ({asset_id}): conditions must be an array")
        for condition_index, condition in enumerate(conditions):
            condition_label = f"{label} ({asset_id}) conditions[{condition_index}]"
            _require(isinstance(condition, dict), f"{condition_label} must be an object")
            _require(isinstance(condition.get("description"), str) and condition["description"].strip(),
                     f"{condition_label}: description is required")
            _require(condition.get("satisfied") is True,
                     f"{condition_label}: every redistribution condition must be satisfied")
            _validate_evidence_path(condition.get("evidence_path"), root=root,
                                    label=condition_label)

    return len(assets)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path, help="path to the JSON bundle rights manifest")
    args = parser.parse_args(argv)
    try:
        manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
        count = validate_manifest(manifest)
    except (OSError, json.JSONDecodeError, ManifestError) as exc:
        print(f"Bundle manifest rejected: {exc}", file=sys.stderr)
        return 1
    print(f"Bundle manifest approved: {count} assets validated")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
