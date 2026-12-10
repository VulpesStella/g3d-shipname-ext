# GameModels3D 舰名本地化

[English](README.en.md) | [Deutsch](README.de.md) | [Español](README.es.md) | [日本語](README.ja.md)

为 [gamemodels3d.com](https://gamemodels3d.com/) 上的 World of Warships 与 Mir Korabley 分支提供游戏客户端官方舰名，修正站点错误或缺失的舰名。

| 修复前 | 修复后 |
| --- | --- |
| ![修复前的 Mir Korabley 列表](docs/screenshots/mk-raiju-before.png) | ![修复后的 Mir Korabley 列表](docs/screenshots/mk-raiju-after.png) |

## 功能

- World of Warships 与国服分支：简体中文界面下修正日本、泛亚战舰的国服和谐名（`鲸` → `大和`、`沈安` → `沈阳`）。
- Mir Korabley：按 Lesta 客户端的战舰索引修正错误套用的 WoWs 舰名（`鳝 (金)` → `HND雷兽`），并补全站点未翻译的舰名。
- Mir Korabley 支持简体中文、繁体中文、英语、德语、西班牙语、日语，跟随站点界面语言。
- 已包含 Mir Korabley Public Test 客户端的新舰名（Joffre、Tonnerre、Foudre、Hijiri、Qingdi），测试服页面可直接显示对应译名。
- 覆盖战舰列表、战舰详情、更新日志和站内搜索结果；3D 查看器重新渲染后舰名仍保持正确。

## 安装

### 油猴脚本

1. 安装 Tampermonkey 或 Violentmonkey。
2. 把 `dist/g3d-shipname.user.js` 拖入浏览器，或新建脚本后粘贴文件内容。

### Chrome 扩展

1. 打开 `chrome://extensions/`，启用“开发者模式”。
2. 点击“加载已解压的扩展程序”，选择 `dist/extension/`。
3. 需要 Chrome 111 或更新版本。

## 支持范围

- 分支：`/games/worldofwarships/`、`/games/mirkorabley/`（均含 `/test` 子分支）与 `/games/wows_china/`
- 舰名语言跟随站点界面语言：World of Warships 与国服分支只修简体中文界面下的日本、泛亚舰名；Mir Korabley 在简体中文、繁体中文、英语、德语、西班牙语、日语界面下使用对应语言，其它界面语言回退英语

## 说明

- 只修正舰名；站点因索引映射错误显示的其他数据（描述、模型等）不会修改。
- 未收录在数据快照中的新战舰保持站点原名。
- 与 gamemodels3d.com、Wargaming、Lesta Studio、LocalizedKorabli 均无隶属关系。

## 致谢

- Samodeus 的 [GameModels3D 舰名修正脚本](https://greasyfork.org/zh-CN/scripts/555597) 提供了最初的问题定位与战舰索引参考。
- [LocalizedKorabli](https://github.com/LocalizedKorabli) 提供 Mir Korabley 各语言舰名数据。

## 许可

本项目以 [CC BY-NC-SA 4.0](LICENSE) 许可发布。舰名数据来源与署名见 [NOTICE.md](NOTICE.md)。隐私政策见 [PRIVACY.md](PRIVACY.md)。

## 开发

构建、测试和数据更新见 [CONTRIBUTING.md](CONTRIBUTING.md)。
