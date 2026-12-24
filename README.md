# 量化研究入門學習網站

給零基礎、但想扎實學會量化研究並應用在真實市場的人。

內容包括學習路線圖、核心觀念、回測陷阱互動實驗、真實案例、論文與資料來源、五個台股專案，以及作品集與面試準備。

## 在自己的電腦上看

直接用瀏覽器打開 `index.html`。不需要安裝任何東西。

## 執行台股專案

需要 Python 3.10 以上版本。

```
pip install requests pandas numpy scipy statsmodels
cd projects
python p1.py
```

資料來自 [FinMind](https://finmind.github.io/)。目前程式只用模擬資料測試過，尚未以真實資料完整驗證。

## 檔案

- `index.html`、`style.css`、`app.js`：網站本體
- `code.js`：網站上顯示的專案程式碼
- `projects/`：同一份程式碼的 `.py` 檔。修改時兩邊要一起更新

本站為學習用途，不構成投資建議。
