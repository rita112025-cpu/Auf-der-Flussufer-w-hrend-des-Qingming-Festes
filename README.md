# 會動的清明上河圖

依北宋張擇端《清明上河圖》的主要場景，用程式重新畫的動態長卷。由右往左看，會依序經過郊外、汴河、虹橋、城門和街市，船、行人、車馬、駱駝和河水都會動。

**這是重繪版，不是真跡，也不含任何原作的影像。** 人物和店家的位置、數量都和原作不同。

## 怎麼看

- 拖動畫面，或按「自動展卷」慢慢走
- 按下方的地名，直接跳到那一段
- 點畫面上的紅點，看簡短說明
- 按「放大」看細節，按「定格」讓畫面停住
- 電腦上也可以用左右方向鍵和滑鼠滾輪

如果裝置設定了「減少動態效果」，畫面一開始會是靜止的。

## 檔案

| 檔案 | 內容 |
| --- | --- |
| `index.html` | 網頁本體 |
| `css/style.css` | 版面樣式 |
| `js/art.js` | 筆墨工具：線、樹、屋、人、牲口、車、船 |
| `js/scene.js` | 長卷佈局：河、橋、城牆、店鋪 |
| `js/actors.js` | 會動的東西：行人、船、駱駝、水、旗、煙 |
| `js/app.js` | 捲動、按鈕、說明文字 |
| `fonts/` | 霞鶩文楷 TC 的部分字，只含網頁用到的字 |

不需要安裝或編譯。在這個資料夾執行 `python3 -m http.server`，再用瀏覽器開啟顯示的網址就能看。

## 說明文字的來源

- [芝加哥大學手卷網站](https://scrolls.uchicago.edu/view-scroll/52)：尺寸、材質、收藏地
- [Smarthistory](https://smarthistory.org/?p=61959)：場景順序、虹橋、題名
- [香港教育局教材](https://www.edb.gov.hk/attachment/tc/curriculum-development/kla/pshe/references-and-resources/chinese-history/ancient_artifacts/Chapter11.pdf)：桅杆、駱駝、店家
- [關鍵評論網](https://www.thenewslens.com/article/122184)：驢隊、城樓、稅務所
- [維基百科](https://en.wikipedia.org/wiki/Qingming_Shanghe_tu)：岸上拉船的人

## 字型授權

字型是霞鶩文楷 TC（LXGW WenKai TC），採 SIL Open Font License 1.1，授權全文在 `fonts/OFL.txt`。
