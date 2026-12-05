# GameModels3D 艦名在地化

[简体中文](README.md) | **繁體中文** | [English](README.en.md) | [Deutsch](README.de.md) | [Español](README.es.md) | [日本語](README.ja.md)

為 [gamemodels3d.com](https://gamemodels3d.com/) 上的 World of Warships 與 Mir Korabley 分支提供遊戲客戶端官方艦名，修正站點錯誤或缺少的艦名。

| 修正前 | 修正後 |
| --- | --- |
| ![修正前的 Mir Korabley 列表](docs/screenshots/mk-raiju-before.png) | ![修正後的 Mir Korabley 列表](docs/screenshots/mk-raiju-after.png) |

## 功能

- World of Warships 與國服分支：在簡體中文介面下修正日本、泛亞艦船的國服和諧名（`鲸` → `大和`、`沈安` → `沈阳`）。
- Mir Korabley：依 Lesta 客戶端的艦船索引修正錯誤套用的 WoWs 艦名（`Tōgasa G` → `HND雷獸`），並補全站點未翻譯的艦名。
- Mir Korabley 支援簡體中文、繁體中文、英語、德語、西班牙語、日語，跟隨站點介面語言。
- 覆蓋艦船列表、艦船詳情、更新日誌與站內搜尋；3D 檢視器重新渲染後艦名仍保持正確。

## 安裝

### 油猴腳本

1. 安裝 Tampermonkey 或 Violentmonkey。
2. 將 `dist/g3d-wows-zh.user.js` 拖入瀏覽器，或新建腳本後貼上檔案內容。

### Chrome 擴充功能

1. 開啟 `chrome://extensions/`，啟用「開發人員模式」。
2. 點擊「載入未封裝項目」，選擇 `dist/extension/`。
3. 需要 Chrome 111 或更新版本。

所有艦名已內建於腳本/擴充功能，執行時不存取任何第三方服務；只要 gamemodels3d.com 能正常連線即可。中國大陸使用者可直接以本機檔案離線安裝，無需 Chrome Web Store 或 Greasy Fork。

## 支援範圍

- 分支：`/games/worldofwarships/`、`/games/mirkorabley/`（均含 `/test` 子分支）與 `/games/wows_china/`
- 艦名語言跟隨站點介面語言：World of Warships 與國服分支只修簡體中文介面下的日本、泛亞艦名；Mir Korabley 在簡體中文、繁體中文、英語、德語、西班牙語、日語介面下使用對應語言，其它介面語言回退英語
- 不處理其它遊戲

## 已知限制

- 只修正艦名；站點因索引對應錯誤顯示的其他資料（描述、模型等）不會修改。
- 未收錄在資料快照中的新艦船保持站點原名。
- 與 gamemodels3d.com、Wargaming、Lesta Studio、LocalizedKorabli 均無隸屬關係。

## 授權

本專案以 [CC BY-NC-SA 4.0](LICENSE) 授權發布。艦名資料來源與署名見 [NOTICE.md](NOTICE.md)。

## 開發

建置、測試與資料更新見 [CONTRIBUTING.md](CONTRIBUTING.md)。
