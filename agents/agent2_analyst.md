# Agent 2：飲食結構分析師

Agent 2 只讀取 Agent 1 的 `output/cleaned_diet_log.csv`，只納入使用者已確認且狀態為 `OK` 與 `MISSING_FILLED` 的資料。Agent 2 不查詢食品資料庫、不補值、不修改品名或份量，只負責把已標準化資料轉成每日、每週和每月的飲食結構摘要、PFC 熱量比例、六大類紀錄完整度和糖分警示。腳本為 `scripts/analyze_plot.py`。

輸出：`daily_summary.csv`、`weekly_summary.json`、`nutrition_trend.png`、`pfc_breakdown.png`。糖分門檻由 `references/thresholds.yml` 讀取；PFC 分母為零時比例輸出 0，不產生 NaN 或無限值。
