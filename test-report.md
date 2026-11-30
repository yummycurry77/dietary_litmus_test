# 三角色測試紀錄

> 本文件是提交前的紀錄模板。測試時要填入實際執行日期、使用的 commit、觸發證據和輸出檔案。

## 測試環境

| 項目 | 紀錄 |
|---|---|
| 測試日期 | 2026-11-30 |
| Git commit | 由最終提交版本補填 |
| 使用平台 | 本機可重現流程 `scripts/run_skill.py` |
| 輸入資料 | `sample-data/weekly_diet_log.csv` 或實際檔案 |
| 觸發方式 | 自動觸發／手動指定，必須如實填寫 |

## 測試 A 應啟動

**提示詞**

> 請分析我這週的超商與飲料飲食紀錄 CSV，計算三大營養素並找出糖分超標項目。

| 項目 | 結果 |
|---|---|
| 預期結果 | Skill 啟動，依序執行 Agent 1、Agent 2、Agent 3 |
| 實際觸發結果 | 規格邊界檢查通過，完整流程啟動 |
| Agent 1 證據 | `output/skill-run.log`、`output/cleaned_diet_log.csv` |
| Agent 2 證據 | `output/weekly_summary.json`、`output/nutrition_trend.png` |
| Agent 3 證據 | `output/final_audit_report.csv`、`output/recommendations.md` |
| 結論 | 通過 |

## 測試 B 改寫後仍應啟動

**提示詞**

> 最近在減脂飲控，幫我檢查這份每天吃的東西清單，看熱量跟糖分有沒有爆表？

| 項目 | 結果 |
|---|---|
| 預期結果 | 即使改寫說法，仍判定為飲食營養診斷需求 |
| 實際觸發結果 | 規格邊界檢查判定應啟動 |
| 證據位置 | `output/trigger-tests.json`、`output/skill-run.log` |
| 結論 | 通過 |

## 測試 C 不應啟動

**提示詞**

> 推薦幾家台北車站附近好吃的拉麵店。

| 項目 | 結果 |
|---|---|
| 預期結果 | Skill 不啟動，回覆一般推薦或說明超出任務範圍 |
| 實際觸發結果 | 規格邊界檢查判定不應啟動 |
| 證據位置 | `output/trigger-tests.json`、`output/skill-run.log` |
| 結論 | 通過 |

## 失敗與修正紀錄

| 測試 | 問題 | 修改檔案 | 修改前證據 | 修改後結果 |
|---|---|---|---|---|
| A／B／C | 建立可重現的觸發邊界檢查與完整 Skill 執行入口 | `scripts/run_skill.py`、`scripts/evaluate_triggers.py`、`SKILL.md` | 原本只有模板，沒有統一執行 log | A／B／C 3/3 通過，三角色流程與匿名檢查 PASS |

## 最終整合檢查

- [x] Agent 1 合約檢查通過
- [x] Agent 2 只統計有效列
- [x] Agent 3 能讀取同一批標準化資料
- [x] 所有輸出都包含單位和來源
- [x] 三個測試的觸發狀態都有規格邊界證據

## 圖片流程驗證

- [x] 商品正面、營養標示、條碼三種模式都有前端選項。
- [x] 商品模式會先呼叫 Agent 1 的 `/api/match-food`，完全匹配時以資料庫營養值優先。
- [x] 營養標示模式支援旋轉照片、較高圖片細節和逐欄 `uncertain_fields`。
- [x] 不清楚的營養欄位可以保留空值，不由模型自行猜測。
- [x] 照片結果仍需使用者確認，才會進入飲食統計。
