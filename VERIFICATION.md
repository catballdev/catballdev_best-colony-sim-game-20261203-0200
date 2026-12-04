# 第三輪驗收

以指定 Node 22 在兩專案共同根目錄執行：

- `verification/v3/colony-check.cjs`：正常開局長時間固定步長模擬及重跑、Lv75／大量建築／居所升級邊界、危機倍率與敗局。
- `verification/v3/build-check.cjs colony`：兩次乾淨建置、SHA-256、vendor 原檔、語法、外部引用、固定步長及 docs 副本。
- `verification/v3/colony-scene.cjs colony`：真實 Three.js 搭配 DOM，驗證操作、等級、升級、預報、任務、390 秒續玩與結算。
- `verification/v3/browser-check.cjs colony`：嘗試真正 Chromium；環境拒絕系統呼叫，啟動失敗。

同目錄 JSON 保存結果。DOM 尺寸狀態測試涵蓋 390×844、1440×900、844×390；沒有真實排版與 WebGL 驗證，不代表已通過視覺、效能、觸控或音效聽感驗收。第二輪歷史驗收保留於 `verification/growth/`。
