# 呆頭魚的盤感商店（buffett-game）

純靜態網站，直接開 `index.html`（或任何靜態伺服器）即可。驗證：`python3 tests/verify.py`（需 `pip install playwright && playwright install chromium`；重算題庫答案、實戰索引、練習題鍵與進出場圖）。


角色（呆頭魚與反派聯盟）原創 SVG 內嵌於 `chars.js`。

遊戲層：`game.js`（音效、獎盃、寶箱、卡片、五座島、蓋塔、守島畫面、海圖）、`defend.js`（守島規則，純計算）、`music.js`（背景音樂，合成音）、`ui.css`（外觀）。守島平衡用 `node tests/balance.mjs` 重測。

`img/` 的 3D 圖是原創模型算出來的：模型在 `art/scene.js`，`art/render.py` 算圖（需 `npm i three@0.170`）、`art/pack.py` 壓縮、`art/font.py` 精簡字型（Noto Sans TC，SIL OFL 1.1，授權見 `img/OFL.txt`）。改了網站文字若出現缺字，重跑 `font.py`。
