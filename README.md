# GameModels3D 舰名本地化

为 [gamemodels3d.com](https://gamemodels3d.com/) 的《战舰世界》（World of Warships）与《米尔科拉布利》（Mir Korabley）分支提供游戏客户端的官方舰名。

- 油猴脚本与 Chrome 扩展两种形态，共用同一套核心逻辑。
- 《米尔科拉布利》分支支持简体中文、繁体中文、英语、德语、西班牙语、日语舰名；《战舰世界》与国服分支修复简体中文界面下的日本、泛亚舰名。
- 只改舰名本身，不动网站其它内容。

## 效果预览

《战舰世界》舰船详情页：国服和谐名 `鲸` 修正为 `大和`，页面标题、面包屑、舰体模块和百科描述同步修正。

| 修复前 | 修复后 |
| --- | --- |
| ![修复前的鲸](docs/screenshots/wows-yamato-before.png) | ![修复后的大和](docs/screenshots/wows-yamato-after.png) |

《米尔科拉布利》日本战列舰列表：站点把 WoWs 的映射套在 Lesta 舰船索引上，`pjsb910` 显示为 `鳝 (金)`；插件按 Lesta 客户端本地化显示为 `HND雷兽`，同时把整页日文舰名换成正确译名。

| 修复前 | 修复后 |
| --- | --- |
| ![修复前的米尔科拉布利列表](docs/screenshots/mk-raiju-before.png) | ![修复后的米尔科拉布利列表](docs/screenshots/mk-raiju-after.png) |

## 它解决什么问题

gamemodels3d 的舰船数据来自游戏客户端，但舰名的本地化映射有两处问题：

1. **《战舰世界》分支的简体中文舰名来自国服客户端**，日本、泛亚科技树的舰名是国服的和谐名，例如 `鲸`（大和）、`芒`（岛风）、`沈安`（沈阳）、`襄安`（鞍山）。
2. **《米尔科拉布利》分支错误地套用了《战舰世界》的舰名映射**。两个客户端的舰船索引使用同一套编号体系，但同一个索引在两边并不总是指向同一艘舰船。例如索引 `pjsb910` 在 Lesta 客户端是 HND 雷兽，gamemodels3d 却显示成 `鳝 (金)` / `Tōgasa G`。此外 Lesta 新加入的舰船在站点没有中文译名。

插件按游戏客户端的官方本地化、以舰船索引查找舰名并替换显示内容。

| 分支 | 界面语言 | 修复效果示例 |
| --- | --- | --- |
| 战舰世界 | 简体中文 | 鲸 → 大和，芒 → 岛风，枍 → 时雨，沈安 → 沈阳，襄安 → 鞍山 |
| 米尔科拉布利 | 简体中文 | 鳝 (金) → HND雷兽，芒 → 岛风，沈安 → 沈阳 |
| 米尔科拉布利 | 繁体中文 | 鯨 → 大和，芒 → 島風，瀋陽 |
| 战舰世界（国服 `/games/wows_china/`） | 简体中文 | 鲸 → 大和，芒 → 岛风，沈安 → 沈阳，襄安 → 鞍山 |
| 米尔科拉布利 | English / Deutsch / Español / 日本語 | 显示 Lesta 客户端对应语言的官方舰名 |

## 支持范围

支持的站点分支：

- `/games/worldofwarships/` 及其 `/test` 子分支（仅在简体中文界面下修复日本、泛亚舰名）
- `/games/mirkorabley/` 及其 `/test` 子分支（按界面语言修复全部舰名）
- `/games/wows_china/`（国服分支，与《战舰世界》分支的修复逻辑相同）

支持的页面：

- 国家、舰种、版本主页面上的舰船列表
- 舰船详情页的标题、浏览器标题、页面描述、面包屑菜单、舰体模块名称、百科描述中的舰名
- 更新日志页面
- 站内搜索结果

不处理其它游戏。

### 语言规则

| 站点界面语言 | 战舰世界分支 / 国服分支 | 米尔科拉布利分支 |
| --- | --- | --- |
| 简体中文 (`zh-cn`) | 修复日本、泛亚舰名 | 简体中文舰名 |
| 繁体中文 (`zh-tw`) | 不处理 | 繁体中文舰名 |
| English (`en`) | 不处理 | 英语舰名 |
| Deutsch (`de`) | 不处理 | 德语舰名 |
| Español (`es`、`es-ar`、`es-mx`) | 不处理 | 西班牙语舰名 |
| 日本語 (`ja`) | 不处理 | 日语舰名 |
| 其它语言 | 不处理 | 英语舰名 |

《战舰世界》与国服分支在简体中文以外的界面语言下本来就显示正确的 WG 舰名，因此不做改动；日语、德语等界面下《米尔科拉布利》分支会退回 Lesta 的英语舰名（站点原本也显示英文舰名，只是其中一部分是错误映射）。

## 在中国大陆使用

插件运行时不发起任何网络请求，舰名数据已内置于脚本/扩展中（约 180 KB），页面加载后只在本地做文本替换；不依赖 GitHub、Greasy Fork、jsDelivr、Google Fonts 或其它境外 CDN。因此只要 gamemodels3d.com 本身可以正常访问，插件的舰名修正就能工作，也不会额外拖慢页面。站点的图片、字体等资源由站点自己加载，与插件无关。

安装渠道不依赖境外商店：

- 油猴脚本：把 `dist/g3d-wows-zh.user.js` 拖进 Tampermonkey / Violentmonkey 即可安装，不需要访问 Greasy Fork；也可以把脚本文件放在国内可访问的镜像上再安装。
- Chrome 扩展：下载或构建 `dist/extension/`，在 `chrome://extensions/` 用“加载已解压的扩展程序”离线安装，不需要 Chrome Web Store。
- 扩展依赖 Chromium 111+ 的 MAIN world 注入；国产 Chromium 内核浏览器如果内核过旧，请改用油猴脚本。

性能上，脚本在 `document-start` 只做一次语言与 URL 判断，随后遍历页面中的舰船链接并替换文本；`MutationObserver` 只处理新增节点，180 KB 的脚本体积和 O(舰船链接数) 的 DOM 操作对现代浏览器可以忽略。

## 安装

### 油猴脚本

1. 安装 [Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/)。
2. 构建脚本（见下）或使用发布包中的 `dist/g3d-wows-zh.user.js`。
3. 在脚本管理器中新建脚本，粘贴文件内容并保存；或者把 `.user.js` 文件拖进浏览器。

### Chrome 扩展

1. 构建扩展（见下）。
2. 打开 `chrome://extensions/`，启用右上角的“开发者模式”。
3. 点击“加载已解压的扩展程序”，选择 `dist/extension/` 目录。

扩展以 `world: "MAIN"`、`document-start` 注入，和油猴脚本的运行时机一致，因此能在页面脚本读取舰船数据之前修正舰名。需要 Chrome 111 或更新版本。

### 构建

需要 Node.js 20+ 与 pnpm：

```bash
pnpm install
pnpm build-data   # 从 data/ 快照生成 src/generated/names.ts
pnpm build        # 输出 dist/g3d-wows-zh.user.js 与 dist/extension/
```

## 更新数据

仓库内提交了数据快照，正常情况下直接 `pnpm build` 即可离线构建。站点或游戏更新后按需刷新：

```bash
pnpm fetch-catalog   # 抓取 gamemodels3d 舰船目录，用于覆盖率检查
pnpm fetch-lesta     # 下载 LocalizedKorabli 各语言本地化，提取舰名
pnpm fetch-wows      # 用 gc-download 从 WGC 客户端提取官方 zh_sg 舰名
pnpm build-data
pnpm build
```

- `fetch-wows` 需要 Rust 工具链和 [gc-download](https://github.com/OpenKorabli/gc-download)：`cargo install gc-download --locked`。它会自动选择 WGC 客户端 `zh_sg`（新加坡简体中文）语言包。注意 WGC 的 `zh` 语言包与国服和谐名一致，不能使用。
- `fetch-lesta` 从 GitHub 下载 [LocalizedKorabli](https://github.com/LocalizedKorabli) 的 `.po` 本地化文件。
- 所有数据快照都在 `data/` 下，可以用 `git diff` 审查译名变化。当前快照覆盖游戏版本 WoWs 15.11.0.0 与 Mir Korabley 26.12：WoWs 及国服分支需要修复的日本、泛亚舰名各 212 个（两个分支的舰船目录均为 212/212），MK 全部 1079 个舰船索引（六个语言均为 1079/1079）。

数据来源、版本与许可详见 [NOTICE.md](NOTICE.md)。

## 工作原理

1. 脚本在 `document-start` 注入，解析当前页面的分支与界面语言。
2. 对页面中的每个舰船链接（`a[href*="/vehicle/"]`）解析出分支和舰船索引，按索引查找目标语言的官方舰名，替换链接文字与 `title` 属性；列表里的等级 `<span>` 原样保留。
3. 舰船详情页额外修正 `<h1>`、`document.title`、`meta[name=description]`、面包屑菜单、舰体模块标签和百科描述中的舰名，并在页面脚本给全局对象 `_vehicle` / `_messages` 赋值时同步修补，保证 3D 查看器重新渲染后仍显示正确舰名。
4. 用 `MutationObserver` 处理站内弹窗、搜索等动态插入的内容。
5. 重复运行是幂等的；没有映射数据的舰船保持站点原样。

## 已知限制

- 只修正舰名。站点若因索引映射错误显示了另一艘舰船的描述、数据或模型，插件不会修正这些内容。
- 插件按站点界面语言选择舰名语言，不提供独立语言开关。
- 站点新增、数据快照尚未收录的舰船会保持原样，直到重新生成数据。
- 国服分支的舰船目录目前与《战舰世界》分支一致；若国服以后加入独立舰船，在数据刷新前这些舰船保持站点原样。
- 与 gamemodels3d.com、Wargaming、Lesta Studio、LocalizedKorabli 均无隶属关系。

## 开发

```bash
pnpm build-data  # 先生成 src/generated/names.ts（pnpm build / pnpm test 会自动执行）
pnpm typecheck   # TypeScript 类型检查
pnpm test        # 单元测试（jsdom）
pnpm e2e         # 对线上页面做端到端检查（需要网络）
```

首次运行端到端检查前需要安装 Chromium：`pnpm exec playwright install chromium`。更新数据时还需要 Rust 工具链与 `gc-download`（见上文）。

目录结构：

```
src/core/       本地化逻辑（URL 解析、语言选择、链接/详情页修补）
src/entry/      油猴脚本与扩展入口
data/wows/      WGC 官方简体中文舰名快照
data/lesta/     LocalizedKorabli 各语言舰名快照
data/catalog/   gamemodels3d 舰船目录（仅用于覆盖率检查）
scripts/        数据抓取、合并与构建脚本
tests/          单元测试
```

添加新语言时，在 `data/lesta/` 放入对应快照、在 `src/core/types.ts` 增加语言标记，并在 `src/core/languages.ts` 与 `scripts/build-data.mjs` 中登记即可。

## 致谢

- [LocalizedKorabli](https://github.com/LocalizedKorabli)（澪刻）提供《米尔科拉布利》各语言本地化。
- [OpenKorabli/gc-download](https://github.com/OpenKorabli/gc-download) 提供 WGC/LGC 客户端文件下载能力。
- [OpenCC](https://github.com/BYVoid/OpenCC) 提供日文汉字到简体中文的转换。
- 前人的 [GameModels3D 战舰世界 船名修正](https://greasyfork.org/zh-CN/scripts/555597) 脚本提供了最初的问题定位与舰船索引数据参考。

## 许可

- 代码以 MIT 许可证发布，见 [LICENSE](LICENSE)。
- 舰名数据来自游戏客户端与 LocalizedKorabli 本地化项目，经 LocalizedKorabli 项目作者授权用于本插件，许可与署名要求见 [NOTICE.md](NOTICE.md)。数据仅用于非商业的粉丝工具。
