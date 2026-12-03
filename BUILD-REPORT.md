# 《永夜爐心：極地殖民地》建置報告

驗收時間：2026-12-03 23:20:02 UTC／香港時間 2026-12-04 07:20:02

結論：遊戲本體、可重現建置、單檔封裝、玩法模型與場景邏輯已完成。**完整驗收仍有兩項未通過條件：真正瀏覽器驗收被環境阻止；整個 src 的隨機字串零匹配與保留原 vendor 的要求互相衝突。不得將本報告解讀為全部驗收無條件通過。**

## 最終產物

- 檔案：`/home/hatch/workspace/makefun/batch2-20261127/paid-games-20261203/colony/out/index.html`。
- 大小：**777,565 bytes**。
- 最終 SHA-256：`80accb5712eaae644de6a3957cd316b79667a7f1d84f782c2a43eed07c7dbbaf`。
- Node：`v22.23.5`，執行檔 `/home/hatch/workspace/tools/node-v22.23.5-linux-x64/bin/node`。
- 兩次均先刪除本專案 out 目錄，再由 `/tmp` 執行本專案 main.ts；兩次 exit code 均為 0，大小及 SHA-256 完全一致。建置沒有讀取另一專案或驗收工具。
- 只須攜帶 `out/index.html` 即具備完整程式與資產；封裝無外部檔案、CDN 或網絡依賴。真正瀏覽器以 file:// 運行的實測受下述環境限制，不能宣稱實測通過。

## 驗收結果

| 項目 | 結果 |
| --- | --- |
| 乾淨建置兩次 | 通過，exit 0／0 |
| 兩次 SHA-256 一致 | 通過，見上述最終雜湊 |
| 自寫 src 的 Math.random／Date.now | 通過，零匹配 |
| 最終 HTML 的 Math.random／Date.now | 通過，零匹配 |
| 對整個 src 執行 Math.random grep | **未通過零匹配條件：原核心第 6 行有 21 處，原檔不可改動** |
| 字面 http://／https:// | 通過，產物零匹配 |
| 實際外部載入標籤、CSS url／匯入與模組依賴 | 通過靜態檢查，單一內嵌傳統 script，無外部依賴 |
| 原始 vendor 完整性 | 通過，兩份原檔雜湊與階段一一致 |
| JavaScript 語法與完整內嵌 script 解析 | 通過 |
| mulberry32 | 通過，同種子 10,000 次一致，值域 [0,1) |
| 60 Hz 固定步長 | 通過，30／60／144 Hz 影格輸入各十秒，均執行 600 個 1/60 秒更新 |
| 可達勝負／終局與資源邊界 | 通過模型驗收，見下文 |
| 真正啟動程式與 DOM 操作 | 通過，開始、暫停、說明、建造及介面更新 |
| 真實 Three.js 場景物件 | 通過，第 180 版，13,200 次固定步更新，幾何與座標皆為有限值 |
| 實際 WebGL、shader 編譯、視覺排版與效能 | **未驗證，Chromium 無法啟動** |
| 實際音效聽感與裝置相容性 | **未驗證；僅驗證振盪器與音量節點建立** |

殖民地以正常起始資源與固定操作策略在 210 秒勝利；三次危機完成、爐心二級、健康 100。六種狀態（閒置、採集、搬運、建造、取暖、進食）、超載熱圈擴張、負資源防護及失敗路徑均經測試。

場景測試使用本機既有 DOM 套件與原 r180 的真實幾何、材質、相機及 Raycaster。它以繪圖替身執行真正啟動程式，**未建立 WebGL context**，因此沒有把模型或 DOM 通過冒稱為瀏覽器繪圖通過。Tycoon 額外驗證真實射線點擊可放置、空格為綠色、佔用格為紅色與取消藍圖；Colony 額外驗證危機與極光狀態可達。

## 隨機性、vendor 與外部網址

`src/vendor/three.core.min.js` 為 381,124 bytes，SHA-256 `61ba0df005b05991361d040d8ff670e1aadfd0ce7aeebd1fdb0725957a8957de`。

`src/vendor/three.module.min.js` 為 338,908 bytes，SHA-256 `e2b5ee6bccd38fd6d8a2428546b83c5f2426d84b152ef82be8055556e3b40eb6`。

兩份原檔保持原樣。原核心含 21 處 Math.random，打包器僅在記憶體副本把呼叫轉換為 Harbor.vendorRng.next()，使用 mulberry32；沒有替換 Three.js 版本或來源，也沒有全域改寫 Math 物件。

原核心第 6 行的 `http://www.w3.org/1999/xhtml` 是建立 Canvas 等 DOM 元素所用的命名空間識別字，**不是授權註解，也不是下載資源**。打包器以等值斜線跳脫保留其意義；產物無字面外部網址。Three.js 的授權註解原樣保留。程式庫雖包含通用載入器定義，遊戲沒有使用它們載入任何資源。

## 已完成內容

雪原低多邊形地形與中央爐心；MeshStandardMaterial 的雪融 shader 注入；八名殖民者狀態機、狀態文字圖示與移動燈光；木／礦／糧循環與木材燃料；酒館及醫療站；寒潮、暴風雪粒子、火警與全場光源警示；危機後極光 shader；即時環繞標題及開局可按的超載供熱。

操作、成本、解鎖與終局條件詳見本專案 README.md。遊戲模型及場景程式都位於本專案。共用核心與 vendor 曾按要求以 cp 從 Tycoon 複製到 Colony；兩個專案可獨立建置。

## 檔案清單

以下為本專案目前全部檔案；歷史階段一日誌保留原內容，最新狀態以本報告為準。

- `BUILD-REPORT.md`
- `README.md`
- `VERIFICATION.md`
- `main.ts`
- `out/index.html`
- `src/core/camera.js`
- `src/core/fx.js`
- `src/core/gamekit.js`
- `src/core/particles.js`
- `src/core/rng.js`
- `src/core/textures.js`
- `src/core/ui.js`
- `src/game/game.js`
- `src/game/model.js`
- `src/main.js`
- `src/style.css`
- `src/vendor/three.core.min.js`
- `src/vendor/three.module.min.js`

工作根目錄另有 `verification/`，保存檢查工具與機讀證據：

- `phase1.json`：共用核心階段一雙建置歷史結果，774,401 bytes，SHA-256 b9546c7024e6a2ce86021e8cf65def510d388690e6e4291f30dbd13463b6ef0b。
- `phase2.json`、`phase3.json`：各遊戲初次完成時的歷史建置結果；後續收尾有警示燈與介面精簡，最終值以上述結果及 final-builds.json 為準。
- `final-builds.json`：最終乾淨雙建置、vendor、語法、離線引用及固定步驗收。
- `model-results.json`、`scene-results.json`、`browser-results.json`：模型、DOM／場景及瀏覽器限制。
- `sessions.json`：相關會話索引。
- `grep-results.json`：實際 grep 指令結果；完整 src exit 0、只有原 vendor 匹配，自寫 src exit 1、零匹配。
- `check-builds.cjs`、`check-models.cjs`、`scene-smoke.cjs`、`check-browser.cjs`、`write-reports.py`：可重跑工具。建置與模型檢查只需指定 Node；DOM／瀏覽器測試使用本環境既有測試套件，其絕對路徑在工具檔中明示，不是遊戲依賴。

## 全部相關 Codex 會話紀錄

已掃描 `~/.codex/sessions` 下可讀取的 rollout JSONL，以本工作路徑、會話工作目錄及遊戲名稱辨識，找出以下四份。包含先前階段一、核心補齊與本次全部階段；兩專案均列出完整共用工作歷史，供日後打包提交。這些是原紀錄路徑，本次沒有複製或修改會話檔。

1. `/home/hatch/.codex/sessions/2026/12/03/rollout-2026-12-03T15-56-44-01a23c9f-4403-7332-bb96-a0d3612949ec.jsonl`
   - 會話時間：`2026-12-03T15:56:44.828Z`；工作目錄：`/home/hatch/workspace/makefun/batch2-20261127/paid-games-20261203/tycoon`。
2. `/home/hatch/.codex/sessions/2026/12/03/rollout-2026-12-03T16-04-09-01a23ca6-1d7e-77f0-917e-ab18e84be79a.jsonl`
   - 會話時間：`2026-12-03T16:04:09.227Z`；工作目錄：`/home/hatch/workspace/makefun/batch2-20261127/paid-games-20261203/tycoon`。
3. `/home/hatch/.codex/sessions/2026/12/03/rollout-2026-12-03T22-50-50-01a23e1a-678f-73f0-a1f4-fe2f161dd29c.jsonl`
   - 會話時間：`2026-12-03T22:50:50.324Z`；工作目錄：`/home/hatch/workspace/makefun/batch2-20261127/paid-games-20261203/tycoon`。
4. `/home/hatch/.codex/sessions/2026/12/03/rollout-2026-12-03T22-52-58-01a23e1c-689e-7751-aea3-135ff93f69fc.jsonl`
   - 會話時間：`2026-12-03T22:52:58.959Z`；工作目錄：`/home/hatch/workspace/makefun/batch2-20261127/paid-games-20261203`。

## 未完成的實機驗收

Chromium 啟動於 `sandbox_host_linux.cc:41` 因 `shutdown: Operation not permitted (1)` 終止，普通與單程序啟動方式均失敗。沒有截圖、真實 GPU shader 編譯結果、FPS、觸控裝置實測或音效聽感結果。上述項目必須在允許瀏覽器啟動的環境完成，不能以此環境的 DOM 測試代替。
