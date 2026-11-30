# 飲食照妖鏡作業交付清單

本清單把老師要求的四項交付物對應到 repository 檔案，方便最後打包與檢查。核心 Skill、測試報告和 ZIP 由組員一負責整合，影片由組員四完成後再補連結。

## 交付物一 Skill 壓縮檔

- 執行 `python scripts/run_skill.py`，確認 `output/skill-run.log` 顯示三個 Agent 與品質檢查 PASS。
- 執行紀錄會同時保存 `output/trigger-tests.json`，用來整理 A／B／C 的預期觸發邊界。它是可重現的邊界檢查，不冒充平台自動觸發 log。
- 執行 `python scripts/package_submission.py`，產生 `submission/dietary_litmus_test_skill.zip`。
- ZIP 必須包含 `SKILL.md`、`agents/`、`scripts/`、`references/`、`sample-data/`、`README.md`、`test-report.md` 和輸出檔案。
- ZIP 不得包含 `.git`、`.env`、API Key、姓名、學號、Email 或本機絕對路徑。
- Skill 文件需說明三種照片模式：商品正面由 Agent 1 查資料庫，營養標示逐欄讀取，條碼／包裝文字用來協助匹配。

## 交付物二 PDF 測試報告

將 `test-report.md` 匯出為 PDF。內容需要包含：

- 題目與資料來源
- Skill 的 name、description、啟動與停止條件
- Agent 1、Agent 2、Agent 3 的輸入、處理、輸出與交接
- 測試 A、B、C 的提示詞、預期結果、實際結果和證據位置
- 執行 log、輸出檔案、品質檢查與匿名檢查
- 若有失敗，列出修改前後差異

## 交付物三 YouTube 影片

由組員四完成 1 至 5 分鐘影片，最長不超過 6 分鐘。影片需展示實際操作、Skill 啟動證據、三角色交接、輸出與限制說明，並附中文字幕。影片連結和 commit 版本補入 `submission.md`。

## 交付物四 AI Tutor

將 YouTube 影片與字幕匯入 ClassTutor，補上至少兩題能指向影片時間點的問答。連結、問題、回答、時間點與正確性補入 `submission.md`。

## 最終匿名檢查

```powershell
python scripts/check_anonymity.py .
```

清理或打包前確認 README、影片畫面、字幕、PDF 和 ZIP 都沒有可辨識身分資訊。
