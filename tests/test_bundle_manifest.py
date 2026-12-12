import tempfile
import unittest
from pathlib import Path

from scripts.validate_bundle_manifest import ManifestError, validate_manifest


def valid_manifest():
    return {
        "schema_version": 1,
        "assets": [{
            "id": "star-catalog",
            "status": "approved",
            "source_urls": ["https://example.org/source"],
            "evidence_path": "data/rights/star-catalog.md",
            "bundle_included": True,
            "redistribution_allowed": True,
            "attribution": {"required": True, "text": "Source attribution"},
            "conditions": [],
        }],
    }


class BundleManifestTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        evidence = self.root / "data/rights/star-catalog.md"
        evidence.parent.mkdir(parents=True)
        evidence.write_text("review", encoding="utf-8")

    def tearDown(self):
        self.temp.cleanup()

    def test_approved_asset_with_evidence_and_attribution_is_accepted(self):
        validate_manifest(valid_manifest(), root=self.root)

    def test_non_approved_status_is_rejected(self):
        for status in ("pending", "unknown", "restricted", "rejected"):
            with self.subTest(status=status):
                manifest = valid_manifest()
                manifest["assets"][0]["status"] = status
                with self.assertRaises(ManifestError):
                    validate_manifest(manifest, root=self.root)

    def test_missing_required_fields_are_rejected(self):
        for field in ("source_urls", "evidence_path", "bundle_included", "redistribution_allowed", "attribution", "status"):
            with self.subTest(field=field):
                manifest = valid_manifest()
                del manifest["assets"][0][field]
                with self.assertRaises(ManifestError):
                    validate_manifest(manifest, root=self.root)

    def test_approved_asset_without_required_attribution_text_is_rejected(self):
        manifest = valid_manifest()
        manifest["assets"][0]["attribution"] = {"required": True, "text": ""}
        with self.assertRaises(ManifestError):
            validate_manifest(manifest, root=self.root)

    def test_unsatisfied_condition_is_rejected(self):
        manifest = valid_manifest()
        manifest["assets"][0]["conditions"] = [{
            "description": "Include license notice", "satisfied": False,
            "evidence_path": "data/rights/notice.md",
        }]
        with self.assertRaises(ManifestError):
            validate_manifest(manifest, root=self.root)

    def test_satisfied_condition_without_evidence_is_rejected(self):
        manifest = valid_manifest()
        manifest["assets"][0]["conditions"] = [{
            "description": "Include license notice", "satisfied": True,
            "evidence_path": "data/rights/notice.md",
        }]
        with self.assertRaises(ManifestError):
            validate_manifest(manifest, root=self.root)

    def test_evidence_path_cannot_escape_repository(self):
        manifest = valid_manifest()
        manifest["assets"][0]["evidence_path"] = "../outside.md"
        with self.assertRaises(ManifestError):
            validate_manifest(manifest, root=self.root)


if __name__ == "__main__":
    unittest.main()
