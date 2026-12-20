"""Positive and negative tests for the feature manifest contract."""

import json
import tempfile
import unittest
from pathlib import Path

from jsonschema import Draft202012Validator, ValidationError

from feature_registry import ROOT, SCHEMA, STACKS, validate


class RegistryTests(unittest.TestCase):
    def setUp(self):
        self.project = ROOT / "stacks/django"
        self.manifest = json.loads((self.project / "features.json").read_text())
        features_by_id = {feature["id"]: feature for feature in self.manifest["features"]}
        self.core = features_by_id["core"]
        self.health = features_by_id["health"]

    def test_actual_manifests(self):
        Draft202012Validator.check_schema(SCHEMA)
        for stack in STACKS:
            with self.subTest(stack=stack):
                project = ROOT / "stacks" / stack
                validate(json.loads((project / "features.json").read_text()), project, stack)

    def test_invalid_ids_statuses_and_paths(self):
        for field, invalid in [
            ("id", "App_Core"),
            ("status", "available"),
            ("ownedPaths", ["../outside"]),
            ("ownedPaths", ["test/../outside"]),
            ("ownedPaths", ["/outside"]),
            ("ownedPaths", ["C:\\outside"]),
        ]:
            with self.subTest(field=field, invalid=invalid):
                original = self.core[field]
                self.core[field] = invalid
                with self.assertRaises(ValidationError):
                    validate(self.manifest, self.project, "django")
                self.core[field] = original

    def test_status_must_match_manifest_kind(self):
        self.core["status"] = "planned"
        with self.assertRaisesRegex(ValueError, "status"):
            validate(self.manifest, self.project, "django")

    def test_duplicate_ids(self):
        self.health["id"] = self.core["id"]
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            validate(self.manifest, self.project, "django")

    def test_missing_requirements(self):
        self.health["requires"] = ["unknown"]
        with self.assertRaisesRegex(ValueError, "reference"):
            validate(self.manifest, self.project, "django")

    def test_dependency_cycles(self):
        self.core["requires"] = ["health"]
        with self.assertRaisesRegex(ValueError, "Cyclic"):
            validate(self.manifest, self.project, "django")

    def test_installed_conflict(self):
        self.health["conflicts"] = ["landing"]
        with self.assertRaisesRegex(ValueError, "Conflicting"):
            validate(self.manifest, self.project, "django")

    def test_symlink_escape(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            project = root / "stack"
            project.mkdir()
            (project / "outside").symlink_to(root, target_is_directory=True)
            self.core["ownedPaths"] = ["outside"]
            with self.assertRaisesRegex(ValueError, "escapes"):
                validate(self.manifest, project, "django")
