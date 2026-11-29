# 唱歌房

用 iPad 選歌、播放原唱並跟著字幕唱，手機可另外開 Discord 收音。這是已發布 Sites 第 16 版的可編輯備份，擷取日期為台北時間 2026-11-29。正式網站為 [唱歌房](https://sing-room-lyrics.wu130248612.chatgpt.site)。

## 在 iPad 上與 ChatGPT 或 Claude 合作

1. 讓有權限的開發工具連到私人儲存庫 `wu8613/sing-room-lyrics`。在 Claude Code 或 ChatGPT 的開發對話中，指定同一個儲存庫與起始分支 `main`。
2. 一次描述一項改動，例如「快歌點選某句字幕後，重新播放也要維持同一行」。請協作者從最新的 `main` 開分支，交回一個 pull request（合併請求）。如果用一般聊天，也可以傳原始碼，請對方回傳改動檔或差異檔。
3. 檢查變更後合併。要把功能送到原網址時，在管理原唱歌房的 ChatGPT 對話中指定 GitHub 的提交或合併請求，請它對照當時的正式歌本，建置並發布到既有 Sites 專案。詳細交接方式見 [開發說明](DEVELOPING.md)。

## 這份備份有什麼

| 內容 | 檔案 |
| --- | --- |
| 336 首歌的歌號、歌名、歌手、原影片、實際播放來源、台語和對唱標記 | `catalog.js`、`backup/catalog.json` |
| 333 首歌詞影片與歌號的對照 | `lyric-videos.js` |
| 逐曲字幕來源、時間單位與預設校正，以及可取得的逐行時間點 | `backup/timelines.json` |
| YouTube 播放、KKBOX 連結與試聽、Apple Music 搜尋、演唱模式、待唱清單、文字歌詞匯入與匯出 | `main.js`、`core.js`、`index.html`、`style.css` |
| 原網站專案設定、鎖定的依賴版本、版本識別與校驗值 | `.openai/hosting.json`、`package-lock.json`、`vite.config.js`、`backup/manifest.json` |
| 可直接用靜態伺服器開啟的已建置頁面 | `dist/` |

多數歌詞跟著原影片的畫面或 CC 播放。時間軸索引保存這些影片的 ID。〈愛人錯過〉及〈轉機〉另外有可讀取的逐行秒數。個人待唱清單和每個影片的手動微調存在原瀏覽器，使用者自行匯入的 LRC 可在唱歌房按「儲存歌詞」存回裝置。

## 本機預覽

使用 Node.js 22.12 以上的相容版本與 npm，於專案根目錄執行。

```sh
npm ci
npm exec vite -- --host 0.0.0.0
```

建立正式檔案並預覽建置結果。

```sh
npm exec vite -- build
npm exec vite -- preview
```

完整 ZIP 收在儲存庫的 `backups/`，內含 `dist/`。GitHub 根目錄提供可編輯原始碼，建置後也會產生 `dist/`。

解開備份後，可先用 `node scripts/verify-snapshot.mjs` 核對原始碼、歌本及時間軸。直接提供桌面或手機瀏覽時，以 HTTP 或 HTTPS 從網站根目錄提供 `dist/`。YouTube、KKBOX、Apple Music 和 LRCLIB 的功能需要網路。
