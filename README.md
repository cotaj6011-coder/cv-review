# 電腦視覺期末考｜講義伴讀與互動複習系統

結合 **「單元故事脈絡」＋「逐頁講義伴讀」＋「互動模擬器」＋「157 題簡答題庫」** 的純靜態複習網站，支援桌面左右雙欄與手機行動裝置閱讀。

## 版權與隱私設計

- 本公開倉庫 **不包含任何老師講義 PDF 或投影片原圖**，所有圖解均為原創撰寫的知識整理與 SVG 架構圖。
- 內建 **「📎 本機掛載老師講義 PDF」** 功能（使用 PDF.js + IndexedDB）：
  - 在電腦或手機瀏覽器中匯入你自己的講義 PDF 後，檔案只會保存在**該裝置瀏覽器的 IndexedDB** 中並於本機渲染，**永遠不會上傳至任何伺服器或 GitHub**。
  - 匯入一次後，即可隨時在「逐頁伴讀」模式中直接對照老師原版投影片與右側白話陪讀解說。

## 建議載入的 5 份講義 PDF

| 章節 | 建議檔案名稱 | 頁數 |
|---|---|---:|
| Ch6 上（W9） | `c6_object_detection_pt1.pdf` | 36 |
| Ch6 下（W9） | `c6_object_detection_pt2.pdf` | 71 |
| Ch7（W10） | `c7_segmentation.pdf` | 42 |
| Ch8（W11） | `c8_autoencoders_and_GAN_full.pdf` | 62 |
| Ch9（W12） | `c9_network_compression.pdf` | 62 |

> 註：`c8_autoencoders_and_GAN_pt1.pdf`（47 頁）內容已完整包含於 `c8_autoencoders_and_GAN_full.pdf`（62 頁），請載入 `full` 版本。

## 本機開發預覽

因為使用 ES Modules 與 `fetch('./data/*.json')`，請透過靜態伺服器開啟（勿直接雙擊 `file://`）：

```bash
python -m http.server 8765
# 瀏覽器開啟 http://localhost:8765/
```
