"""Validate maintainer manifests against the schema and their own stack trees."""

import json
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
STACKS = ("typescript", "django", "laravel")
SCHEMA = json.loads((ROOT / "schemas/feature.schema.json").read_text())


def validate(manifest, project, stack):
    Draft202012Validator(SCHEMA).validate(manifest)
    if manifest["stack"] != stack or manifest["packageId"] != f"hackzero-{stack}":
        raise ValueError("Manifest identity must match its stack")

    features = manifest["features"]
    by_id = {feature["id"]: feature for feature in features}
    names = [name for feature in features for name in [feature["id"], *feature["aliases"]]]
    if len(names) != len(set(names)):
        raise ValueError("Duplicate feature ID or alias")

    visited = set()
    active = set()

    def dependencies(feature_id):
        if feature_id in active:
            raise ValueError("Cyclic feature dependencies")
        if feature_id in visited:
            return
        active.add(feature_id)
        for requirement in by_id[feature_id]["requires"]:
            dependencies(requirement)
        active.remove(feature_id)
        visited.add(feature_id)

    for feature in features:
        expected_status = "installed" if manifest["kind"] == "installed" else "planned"
        if feature["status"] != expected_status:
            raise ValueError("Feature status does not match manifest kind")
        references = set(feature["requires"]) | set(feature["conflicts"])
        if references - by_id.keys() or feature["id"] in feature["conflicts"]:
            raise ValueError("Invalid feature reference")
        if expected_status == "installed" and feature["conflicts"]:
            raise ValueError("Conflicting features are installed")
        root = project.resolve()
        for owned in feature["ownedPaths"]:
            resolved = (root / owned).resolve()
            if resolved == root or not resolved.is_relative_to(root):
                raise ValueError("Owned path escapes its stack")
            if expected_status == "installed" and not resolved.exists():
                raise ValueError("Installed feature owns a missing path")

    for feature_id in by_id:
        dependencies(feature_id)
