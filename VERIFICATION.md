# 改造驗收

指定 Node 22 執行下列工具（工作目錄為兩專案共同根目錄）：

- `verification/growth/colony-pace.cjs`：完整正常遊玩節奏與逐級經驗來源。
- `verification/growth/colony-model-check.cjs`：解鎖、成本、預警、冷卻、勝負、資源及確定性。
- `verification/growth/build-check.cjs colony`：雙乾淨建置、SHA、vendor、語法、固定步長、離線及 docs 副本。
- `verification/growth/scene-check.cjs colony`：DOM 與真實 Three.js 場景操作，使用本機既有 jsdom，沒有 WebGL。

JSON 證據同目錄。Chromium 無法啟動，實際視覺排版、WebGL shader、效能、觸控及音效聽感尚未驗證；不得以 DOM 結果代稱實機通過。完整數字與限制見 BUILD-REPORT.md。
