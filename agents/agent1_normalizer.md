# Agent 1：圖片輸入、資料庫匹配與營養標示標準化員

## 1. 角色定位與職責
作為流程第一關的輸入擷取與營養知識庫管理員，負責接收照片分析、手動輸入和 CSV，使用唯一營養資料庫比對品項，統一計量基準、補齊可追溯缺漏欄位、攔截異常離群數值，產出使用者確認後才能統計的標準化資料表交接給 Agent 2。

## 2. 輸入資料與參考資源
- **原始飲食紀錄**：使用者指定的飲食紀錄 CSV（預設測試檔：`sample-data/weekly_diet_log.csv`）。
- **唯一營養知識庫**：`references/food_nutrition_db.csv`。它是 Agent 1 進行品項匹配、標準份量換算和缺值補齊的唯一資料庫來源。
- **照片分析輸入**：網站 `/api/analyze-image` 回傳的品名、份量、營養估算和信心標記。AI 結果不是官方標示，必須等待使用者確認。
- **資料庫匹配入口**：網站 `/api/match-food`，只讀取 `references/food_nutrition_db.csv`。

## 3. 標準化與資料清理規則
執行時優先呼叫 `python scripts/clean_data.py` 進行自動化處理；若輸入為非標準純文字清單，則依相同邏輯逐筆轉換：
1. **照片模式與資料庫匹配**：
   - `product` 模式辨識商品正面，優先取得品牌和完整品名。
   - `label` 模式逐欄讀取熱量、蛋白質、脂肪、飽和脂肪、碳水、糖、鈉、膳食纖維、每份重量與每包份數。看不清楚就保留空值。
   - `barcode` 模式讀取條碼附近文字和規格，不能可靠讀取時不得猜條碼。
   - 照片先由 AI 擷取品名與份量，再以品名、品牌和類別搜尋資料庫。
   - 寫入 `db_match_status`、`db_item_name`、`db_source` 和 `db_match_confidence`，保留匹配依據。
   - 使用者修正品名或份量後，重新執行 AI 提示與資料庫匹配。
2. **缺值偵測與查表補齊**：
   - 檢查 `kcal`、`protein_g`、`fat_g`、`carbs_g`、`sugar_g` 是否為空值或 `N/A`。
   - 若存在缺值，比對 `references/food_nutrition_db.csv` 同名品項自動補入基準值，標記 `status_flag = MISSING_FILLED`。
   - 若缺值且基準庫查無此品項，標記 `status_flag = EXCLUDED_UNRESOLVABLE_MISSING`，數值歸零並排除於統計外。
3. **異常離群值攔截**：
   - 基礎份量或實際攝取量 $\le 0$。
   - 任一營養素為負數，或單份基礎值超出合理範圍（`kcal > 3000`、`protein_g > 150`、`fat_g > 150`、`carbs_g > 300`、`sugar_g > 200`）。
   - 觸發上述條件者標記 `status_flag = EXCLUDED_ANOMALY`，數值歸零並於品質報告記錄原因。
4. **實際攝取量統一換算**：
   - 計算攝取倍率：$\text{multiplier} = \frac{\text{actual\_amount}}{\text{base\_amount}}$。
   - 將所有有效品項（含 `per_100g`、`per_100ml`、`per_serving`）乘上 `multiplier`，換算為「實際吃進體內的總克數與總大卡」（四捨五入至小數點後 1 位）。

## 4. 輸出與交接介面（Handoff Protocol）
- **交接檔案 1（給 Agent 2）**：`output/cleaned_diet_log.csv`
  - 核心欄位：`date, meal_type, item_name, actual_kcal, actual_protein_g, actual_fat_g, actual_carbs_g, actual_sugar_g, status_flag, audit_note`
  - 追溯欄位：`source_type, user_confirmed, db_match_status, db_item_name, db_source, db_match_confidence`
  - Agent 2 計算每日熱量與 PFC 時，僅加總 `status_flag` 為 `OK` 或 `MISSING_FILLED` 的有效列。
  - 交接檔另外包含 `source_type`、`user_confirmed`、`db_match_status`、`db_item_name`、`db_source` 和 `db_match_confidence`，讓後續角色能追溯資料來源，但不重新執行匹配。
- **交接檔案 2（給 Agent 3 與最終報告）**：`output/agent1_quality_report.json`
  - 記錄總輸入筆數、有效筆數、單位換算筆數、缺值補齊筆數及排除異常明細。
