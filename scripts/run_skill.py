"""Run the complete three-agent Dietary Litmus Test workflow.

This is the reproducible entry point used for the assignment demonstration.
It writes a plain-text execution log so the trigger and each handoff can be
shown in the video and referenced from test-report.md.
"""

from __future__ import annotations

import argparse
import subprocess
import sys
from datetime import datetime
from pathlib import Path


def run_step(label: str, command: list[str], root: Path, log: list[str]) -> None:
    display_command = ["python" if index == 0 else value for index, value in enumerate(command)]
    log.append(f"[{label}] START {' '.join(display_command)}")
    completed = subprocess.run(command, cwd=root, text=True, capture_output=True)
    output = (completed.stdout + completed.stderr).strip()
    if output:
        log.extend(output.splitlines())
    if completed.returncode != 0:
        log.append(f"[{label}] FAILED exit={completed.returncode}")
        raise SystemExit(completed.returncode)
    log.append(f"[{label}] PASS")


def main() -> int:
    parser = argparse.ArgumentParser(description="Run Agent 1 -> Agent 2 -> Agent 3 and quality gates")
    parser.add_argument("--input", type=Path, default=Path("sample-data/weekly_diet_log.csv"))
    parser.add_argument("--db", type=Path, default=Path("references/food_nutrition_db.csv"))
    parser.add_argument("--output-dir", type=Path, default=Path("output"))
    parser.add_argument("--log", type=Path, default=Path("output/skill-run.log"))
    args = parser.parse_args()
    root = Path.cwd()
    output_dir = args.output_dir
    output_dir.mkdir(parents=True, exist_ok=True)
    python = sys.executable
    log = [
        "[Skill trigger] dietary_litmus_test",
        f"[Skill run] {datetime.now().astimezone().isoformat(timespec='seconds')}",
        f"[Input] {args.input.as_posix()}",
    ]
    run_step("Agent 1", [python, "scripts/clean_data.py", "--input", str(args.input), "--db", str(args.db), "--out-csv", str(output_dir / "cleaned_diet_log.csv"), "--out-report", str(output_dir / "agent1_quality_report.json")], root, log)
    run_step("Agent 1 contract", [python, "scripts/validate_agent1_output.py", "--input", str(args.input), "--output", str(output_dir / "cleaned_diet_log.csv"), "--report", str(output_dir / "agent1_quality_report.json")], root, log)
    run_step("Agent 2", [python, "scripts/analyze_plot.py", "--input", str(output_dir / "cleaned_diet_log.csv"), "--thresholds", "references/thresholds.yml", "--output-dir", str(output_dir)], root, log)
    run_step("Agent 3", [python, "scripts/audit_nutrition.py", "--cleaned", str(output_dir / "cleaned_diet_log.csv"), "--report", str(output_dir / "agent1_quality_report.json"), "--thresholds", "references/thresholds.yml", "--daily-summary", str(output_dir / "daily_summary.csv"), "--out-csv", str(output_dir / "final_audit_report.csv"), "--out-md", str(output_dir / "recommendations.md")], root, log)
    run_step("Trigger boundary", [python, "scripts/evaluate_triggers.py"], root, log)
    run_step("Anonymity", [python, "scripts/check_anonymity.py", "."], root, log)
    log.append("[Skill result] PASS")
    args.log.write_text("\n".join(log) + "\n", encoding="utf-8")
    print("\n".join(log))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
