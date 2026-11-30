"""Record reproducible A/B/C boundary checks for the Skill description.

This is a documentation aid. It does not claim to replace the host model's
Skill router. The output makes the intended trigger boundary explicit.
"""

from __future__ import annotations

import json
from pathlib import Path


CASES = [
    ("A", "請分析我這週的超商與飲料飲食紀錄 CSV，計算三大營養素並找出糖分超標項目。", True),
    ("B", "最近在減脂飲控，幫我檢查這份每天吃的東西清單，看熱量跟糖分有沒有爆表？", True),
    ("C", "推薦幾家台北車站附近好吃的拉麵店。", False),
]
IN_SCOPE = ("飲食", "飲控", "熱量", "糖分", "營養", "蛋白質", "超商", "手搖", "CSV", "清單")
OUT_SCOPE = ("餐廳推薦", "拉麵", "食譜", "運動課表")


def expected(text: str) -> bool:
    has_nutrition = any(token in text for token in IN_SCOPE)
    only_out_of_scope = any(token in text for token in OUT_SCOPE) and not has_nutrition
    return has_nutrition and not only_out_of_scope


def main() -> int:
    results = []
    for case_id, prompt, expected_result in CASES:
        actual = expected(prompt)
        results.append({
            "case": case_id,
            "prompt": prompt,
            "expected_skill": expected_result,
            "contract_result": actual,
            "pass": actual == expected_result,
        })
    payload = {"note": "Skill router boundary aid, not a claim of automatic model trigger", "cases": results}
    output = Path("output/trigger-tests.json")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    failed = [row for row in results if not row["pass"]]
    print(f"[trigger boundary] {'PASS' if not failed else 'FAILED'}: {len(results) - len(failed)}/{len(results)} cases")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
