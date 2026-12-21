"""Checks for the repository's public/private file boundary."""

from pathlib import Path
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]


class RepositoryHygieneTests(unittest.TestCase):
    def test_private_and_generated_paths_are_ignored(self):
        paths = [
            "docs/promt/master_promt.MD",
            "docs/promt_report/promt_1_report.md",
            "docs/promt_checklist.md",
            "stacks/typescript/.env.production",
            "stacks/django/.env",
            "stacks/laravel/storage/logs/laravel.log",
            "stacks/typescript/node_modules/package/index.js",
            "stacks/django/db.sqlite3",
            "stacks/flutter/.flutter-plugins",
            "stacks/flutter/.flutter-plugins-dependencies",
            "stacks/laravel/vendor/autoload.php",
            "packages/cli/templates/laravel.json",
            "packages/cli/dist/cli.js",
        ]
        result = subprocess.run(
            ["git", "check-ignore", "--no-index", "--stdin"],
            cwd=ROOT,
            input="\n".join(paths) + "\n",
            text=True,
            capture_output=True,
            check=True,
        )
        self.assertEqual(set(result.stdout.splitlines()), set(paths))

    def test_public_paths_remain_trackable(self):
        paths = [
            "docs/architecture.md",
            "docs/quality-gates.md",
            "stacks/typescript/package-lock.json",
            "stacks/laravel/composer.lock",
            "packages/cli/package-lock.json",
            "packages/cli/assets/laravel/gitignore",
            "stacks/django/uv.lock",
            "stacks/laravel/.env.example",
            "stacks/laravel/storage/framework/views/.gitignore",
            "skills/supertrack/SKILL.md",
            ".agents/skills/supertrack/SKILL.md",
            ".claude/skills/supertrack/SKILL.md",
        ]
        result = subprocess.run(
            ["git", "check-ignore", "--no-index", "--stdin"],
            cwd=ROOT,
            input="\n".join(paths) + "\n",
            text=True,
            capture_output=True,
            check=False,
        )
        self.assertEqual(result.returncode, 1, result.stderr or result.stdout)
        self.assertEqual(result.stdout, "")

    def test_skill_discovery_copies_match_canonical(self):
        canonical = (ROOT / "skills/supertrack/SKILL.md").read_bytes()
        for path in (
            ".agents/skills/supertrack/SKILL.md",
            ".claude/skills/supertrack/SKILL.md",
        ):
            with self.subTest(path=path):
                self.assertEqual((ROOT / path).read_bytes(), canonical)


if __name__ == "__main__":
    unittest.main()
