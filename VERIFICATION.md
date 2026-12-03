# Colony 驗收紀錄

獨立遊戲本體、模型勝負流程與雙建置已完成；瀏覽器視覺／WebGL／音效尚未實機驗證。

- Node v22.23.5 雙建置均 exit 0。
- 產物 783235 bytes，SHA-256 `1ed5862415702a8583619c3030fa1155e047254cd59ca0a784301200acbd7774`。
- 可重現證據：../verification/phase2.json、model-results.json。
- 複製 tycoon 全部 core、兩份 vendor 與建置骨架後，在本專案獨立撰寫 model.js、game.js 與啟動介面。
- 產物無外部資源與非種子隨機呼叫；自寫 src 無 Math.random 或 Date.now。原 vendor 核心的 21 處 Math.random 保留，打包副本改接 mulberry32；整個 src 的字串零匹配條件因此未通過。
- 原始 vendor 的兩份 SHA 與 Tycoon 一致，未改動。
- 最終乾淨重建及詳細驗收見 BUILD-REPORT.md。

## 最終收尾驗收

- 產物 777,565 bytes，最終 SHA-256 `80accb5712eaae644de6a3957cd316b79667a7f1d84f782c2a43eed07c7dbbaf`。
- 指定 Node 22 乾淨雙建置 exit 0／0，雜湊一致。
- 單檔、無外部資源引用，自寫 src 及產物無 Math.random／Date.now。
- 原 vendor 核心 21 處 Math.random 保留；整個 src 零匹配條件未通過。
- 模型與 DOM／真實 Three 場景邏輯驗收通過；真正 WebGL／shader／排版／效能／音效聽感未驗證。
- README、BUILD-REPORT 與四份相關會話路徑已補齊。詳細證據見 BUILD-REPORT.md。
