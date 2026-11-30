"""Create the anonymous Skill ZIP required by the assignment."""

from __future__ import annotations

import argparse
import zipfile
from pathlib import Path


INCLUDE = [
    "SKILL.md", "README.md", "DATA_CONTRACT.md", "CONTRIBUTING.md",
    "TEAM_WORK_PLAN.md", "DELIVERABLES.md", "VIDEO_SCRIPT.md", "test-report.md", "submission.md",
    "agents", "scripts", "references", "sample-data", "output",
]
EXCLUDE_NAMES = {".git", "__pycache__", ".env"}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=Path("submission/dietary_litmus_test_skill.zip"))
    args = parser.parse_args()
    root = Path.cwd()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(args.output, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for entry in INCLUDE:
            path = root / entry
            if path.is_file():
                archive.write(path, path.as_posix())
                continue
            for child in path.rglob("*"):
                if not child.is_file() or any(part in EXCLUDE_NAMES for part in child.parts):
                    continue
                archive.write(child, child.relative_to(root).as_posix())
    print(f"[package] PASS: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
