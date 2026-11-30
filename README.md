# 飲食照妖鏡

技術 repository 名稱：`dietary_litmus_test`

## 專案目的

這個 Skill 協助外食與飲控族檢查超商鮮食、包裝飲品和手搖飲的營養攝取。它會先把不同標示單位換算成實際攝取量，再統計每日與每週的熱量、PFC 和糖分，最後用營養公式覆核資料是否合理。

本專案處理的是可追溯的資料分析流程，不是醫療診斷，也不會在缺乏資料時自行捏造營養數字。網站是這個 Skill 的操作展示層，核心評分內容仍以 `SKILL.md`、三個 Agent、資料合約、測試與輸出檔案為準。

## 三角色流程

```text
原始飲食紀錄
  -> Agent 1 AI 輸入擷取、食品資料庫比對與標示標準化
  -> Agent 2 飲食結構分析
  -> Agent 3 公式覆核與個人化建議
  -> 品質檢查
  -> 診斷報告
```

詳細啟動條件、例外處理和品質門檻請見 [`SKILL.md`](SKILL.md)；欄位與檔案交接規格請見 [`DATA_CONTRACT.md`](DATA_CONTRACT.md)。
成員一的分階段工作與完成定義請見 [`MEMBER1_PLAN.md`](MEMBER1_PLAN.md)；Agent 1 的整合評估請見 [`AGENT1_REVIEW.md`](AGENT1_REVIEW.md)。
測試紀錄模板請見 [`test-report.md`](test-report.md)，整合檢查請見 [`INTEGRATION_CHECKLIST.md`](INTEGRATION_CHECKLIST.md)。
四位組員的完整分工請見 [`TEAM_WORK_PLAN.md`](TEAM_WORK_PLAN.md)。
組員一的網站介面與實作規格請見 [`MEMBER1_IMPLEMENTATION.md`](MEMBER1_IMPLEMENTATION.md)。

## 網站原型

網站原型位於 `web/`，可展示手動新增、商品正面／營養標示／條碼照片輸入、照片旋轉、AI 結果確認與修正重跑、Agent 1 資料庫匹配、日／最近 7 天／最近 30 天概況、六大類食物檢查、單筆編輯刪除、飲食提醒分數、個人化建議和四位數跨裝置同步。網站資料在進入報表前由使用者確認，示範案例是虛構情境，不代表任何真實人物的飲食紀錄。

未建立個人代碼時，飲食紀錄和身體指數會使用瀏覽器的 `localStorage` 保存。建立四位數個人代碼並完成 Supabase 設定後，資料會同步到雲端，手機與電腦可以載入同一份紀錄。

在 repository 根目錄啟動本機預覽：

```powershell
python -m http.server 8000 --directory web
```

然後開啟 <http://localhost:8000>。第一次開啟會要求輸入身高、體重、年齡、性別、活動量和目標，資料會保存在瀏覽器並用於估算建議攝取量。手動輸入和 CSV 會直接保存；照片會先縮小後由 Agent 1 送到 `/api/analyze-image`，再送到 `/api/match-food` 比對營養資料庫，回傳結果仍需使用者確認才會加入。正式環境的 CGU API 金鑰必須放在後端環境變數，不能放進 `web/app.js`。

## 啟用正式圖片分析 API

repository 已附上 Vercel Node serverless function：`api/analyze-image.js` 和 `api/personalized-insight.js`。Vercel 設定同時把根路徑導向 `web/`，因此部署完成後網站、圖片分析和三日個人化分析會使用同一個網址。部署時在 Vercel 專案設定：

1. 將 `CGU_API_KEY` 設為長庚大學 Mercury API 金鑰。API 位址預設為 `https://air.cgu.edu.tw/cgullmapi/v1`，可用 `CGU_BASE_URL` 覆寫。`CGU_VISION_MODEL` 建議設定為 `gpt-6.1-terra`，也可設定 `ALLOWED_ORIGIN`。
2. 部署 repository 根目錄，確認 `/api/analyze-image` 可用。
3. 使用 Vercel 網址開啟網站。前端會自動使用同源的 `/api/analyze-image`，不需要修改 `web/app.js`。

### 偷懶版跨裝置同步

網站支援四位數個人代碼。使用者可以在「跨裝置同步」建立代碼，之後在其他手機或電腦輸入同一組代碼載入紀錄。代碼本身就是存取憑證，請不要公開分享。

要啟用雲端同步，請在 Supabase SQL Editor 執行 `references/supabase-schema.sql`，再在 Vercel 專案設定以下環境變數：

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ACCOUNT_CODE_SALT`，請使用一組隨機長字串

Vercel API 會以雜湊後的四位數代碼查詢 `diet_accounts`，不會把原始代碼寫入資料庫。沒有設定這三個環境變數時，網站仍可使用本機模式，跨裝置同步會顯示設定提示。

### 圖片分析修正重跑

圖片分析完成後，可以修改品名或份量，再按「用修改後的品名與份量再分析」。前端會把修正內容和原始照片再次送到 `/api/analyze-image`，模型會依照新的提示重新估算，使用者確認後才會加入紀錄。

GitHub Pages 仍可作為靜態展示網址。要啟用正式圖片分析，請使用 Vercel 部署後的同源網址。學校 API 金鑰若曾出現在截圖、聊天或公開紀錄，請先撤銷再建立新金鑰。

## 目錄

```text
SKILL.md                         主控流程、觸發條件與品質門檻
DATA_CONTRACT.md                 Agent 之間的欄位與輸出合約
CONTRIBUTING.md                  GitHub 分支與 Pull Request 規範
agents/                          三個角色的工作說明
scripts/                         資料清理與分析腳本
references/                      基準營養資料和專案設定
sample-data/                     最小可重現測試資料
output/                          執行後產生的交接報告與圖表
```

## 最小重現流程

完整三角色流程請直接執行：

```powershell
python scripts/run_skill.py
```

執行紀錄會寫入 `output/skill-run.log`，觸發邊界結果會寫入 `output/trigger-tests.json`，可用於測試報告與影片中的 Skill 啟動證據。`trigger-tests.json` 是規格邊界檢查，不冒充平台自動觸發紀錄。若要分別展示每個 Agent，再使用下列單步指令。

在 repository 根目錄執行：

```powershell
python scripts/clean_data.py `
  --input sample-data/weekly_diet_log.csv `
  --db references/food_nutrition_db.csv `
  --out-csv output/cleaned_diet_log.csv `
  --out-report output/agent1_quality_report.json
```

三個 Agent 在相同的 `output/` 目錄交接結果，不改動前一階段的輸出欄位。

成員一可在 Agent 2 接手前執行合約檢查：

```powershell
python scripts/validate_agent1_output.py
```

### 作業交付物

- Skill 壓縮檔：由 `python scripts/package_submission.py` 產生 `submission/dietary_litmus_test_skill.zip`。
- PDF 測試報告：將 `test-report.md` 匯出為 PDF，保留 A／B／C 結果、執行證據、輸出檔案和失敗修正紀錄。
- YouTube 影片與中文字幕：由組員四依 `submission.md` 補上連結和時間軸，本次不代拍影片。
- AI Tutor：匯入影片與字幕後，補上兩題問答和影片時間點。

### 組員一目前已完成

- 建立 Skill 核心流程與啟動邊界。
- 定義三個 Agent 的資料交接合約。
- 建立 GitHub 分支、PR 和合併規範。
- 建立 Agent 1 合約驗證工具。
- 建立 A／B／C 測試模板與整合檢查清單。
- 建立匿名資料檢查工具。
- 定義網站的照片、影片、CSV 和手動輸入介面。
- 建立 `scripts/run_skill.py`，固定觸發、三角色交接、品質檢查和匿名檢查順序。
- 建立 `scripts/package_submission.py`，排除 `.git`、環境檔和快取後產生匿名 Skill ZIP。

### 組員一後續工作

- 審查組員三的 Agent 2 PR。
- 審查組員四的 Agent 3 PR。
- 執行完整三角色流程與 A／B／C 測試。
- 確認網站、影片、AI Tutor 和 GitHub 使用同一版本。
- 完成匿名 ZIP 與最終交付檢查。

## 測試資料刻意包含的情境

- `per_100ml` 和 `per_100g` 的單位換算。
- 手搖飲缺少熱量或糖分欄位。
- 查無基準資料的缺值品項。
- 負熱量、過高蛋白質和極端熱量。
- 正常資料與高糖飲品，方便測試每日警示。

## 資料來源

`references/food_nutrition_db.csv` 是 Agent 1 使用的唯一營養知識庫，來源欄位記錄每筆資料的公開標示或資料庫來源。它負責照片品項匹配、標準份量換算和缺值補齊。Agent 2 不重新查詢這個資料庫。Agent 3 使用 `references/smart_swap_guide.md` 的建議知識庫，不重新修改營養數值。正式報告應保留來源網址、擷取日期與資料版本；若使用模擬資料，必須在報告中明確註明。

## 觸發測試

- A 應啟動：分析一週超商與飲料 CSV，計算三大營養素並找出糖分超標項目。
- B 改寫後仍應啟動：檢查每天吃的東西清單，看熱量和糖分是否過高。
- C 不應啟動：推薦台北車站附近好吃的拉麵店。

測試時要記錄觸發結果、執行歷程、輸出檔案和任何 `SKILL.md` 修正。

提交前可執行匿名檢查：

```powershell
python scripts/check_anonymity.py .
```
