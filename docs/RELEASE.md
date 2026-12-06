# 发布与自动化

本项目通过 GitHub Actions 自动构建、打包并发布到 Chrome Web Store；Greasy Fork 没有写入 API，使用“从 URL 导入并自动同步”的官方机制由 GitHub Release 驱动。

## 结论

| 平台 | 可以自动化的部分 | 必须手动一次的部分 |
| --- | --- | --- |
| Chrome Web Store | 上传新版本、提交审核、查询状态、取消提交、回滚 | 注册开发者账号、创建首个条目、填写商店资料与隐私、配置服务账号 |
| Greasy Fork | 源码由 GitHub Release 更新后自动同步（可加 webhook 即时触发） | 首次从 URL 导入脚本、打开自动同步 |

Chrome Web Store 的自动化基于官方 [Chrome Web Store API v2](https://developer.chrome.com/docs/webstore/api/reference/rest)，API 无法创建新条目，所以首版必须在开发者后台手动上传。Greasy Fork 官方明确表示没有更新 API，只提供只读 JSON API 和需要人工确认的预填表单；脚本的“从 URL 同步”是受支持的自动化方式。

## 名称与描述

扩展与油猴脚本的名称、描述统一放在 `src/extension/_locales/<locale>/messages.json`：

- Chrome 扩展通过 manifest 的 `__MSG_*` 占位符按浏览器语言显示名称与描述；
- Greasy Fork 和用户脚本管理器通过生成的 `@name:xx`、`@description:xx` 元数据显示对应语言。

修改后重新 `pnpm build` 即可；如果 Chrome Web Store 后台提供多语言商店详情，可填入相同文案。

## 版本与触发

1. 修改 `package.json` 的 `version`（同时更新 `CHANGELOG.md`）。
2. 提交后打标签并推送：

   ```bash
   git tag v0.2.0
   git push origin v0.2.0
   ```

3. `Release` workflow 会校验 `v<package.json version>` 与标签一致，然后构建、测试、打包、发布。

也可以在 Actions 页面手动运行 `Release`，输入已有标签和是否发布到 Chrome Web Store。

## GitHub Actions

- `.github/workflows/ci.yml`：push 到 `main` 和 PR 时执行安装、类型检查、单元测试、构建和扩展打包，并上传构建产物。
- `.github/workflows/release.yml`：标签推送（或手动触发）时执行发布：
  1. 校验版本号；
  2. 类型检查、单元测试、构建扩展油猴脚本；
  3. `pnpm package:extension` 生成 `dist/g3d-shipname-extension.zip`；
  4. 创建 GitHub Release，附带 `g3d-shipname.user.js` 和 `g3d-shipname-extension.zip`；
  5. 若配置了 Chrome Web Store 凭据，调用 API 上传并提交审核；
  6. 在 job summary 里输出 Greasy Fork 同步 URL。

  先创建 Release 再发布到商店，这样即使商店发布失败，Greasy Fork 的同步源也已经就绪。

## Chrome Web Store 一次性配置

1. 注册 Chrome Web Store 开发者账号，并给用于发布的 Google 账号开启两步验证（API 发布的前提）。在开发者后台的 **Account** 页面填写并验证联系邮箱；这个邮箱会显示在扩展详情页的联系信息中，发布前必须验证。
2. 注册过程中会要求声明 **交易者 / 非交易者**（EU Digital Services Act 要求）：
   - 本插件免费、无广告、无付费功能，也不属于发布者的职业或商业活动，按**非交易者**声明即可；商店会提示欧盟消费者相关消费者权利可能不适用。
   - 如果以公司或商业产品发布，或者插件带收费、广告、商业推广等，应声明为**交易者**；需要提供法定名称、电话（短信验证）和地址，这些信息会公开显示在扩展的商店页面。
   - 状态之后可以修改；但修改国家、电话、名称会触发重新验证。请如实声明。
3. 在开发者后台创建条目，手动上传首版：

   ```bash
   pnpm build
   pnpm package:extension
   # 上传 dist/g3d-shipname-extension.zip
   ```

   填写商店资料与隐私页面。扩展不加载远程代码；隐私表单按下一节“商店隐私表单”填写。
4. 在 [Google Cloud Console](https://console.cloud.google.com/) 创建项目并启用 **Chrome Web Store API**（[直接打开 API 页面](https://console.cloud.google.com/apis/library/chromewebstore.googleapis.com)）。
5. 创建服务账号（Service Account）：在 Google Cloud Console 打开 [IAM 与管理 → 服务账号](https://console.cloud.google.com/iam-admin/serviceaccounts)（或 [凭据页面](https://console.cloud.google.com/apis/credentials)，点“创建凭据 → 服务账号”）。不需要给服务账号分配角色。然后按官方文档 [Use a service account](https://developer.chrome.com/docs/webstore/service-accounts) 把服务账号邮箱添加到 Chrome Web Store 开发者后台的 Account 区域。一个 publisher 只能添加一个服务账号。
6. 获取两个 ID：
   - **Publisher ID**：开发者后台 Publisher → Settings；
   - **Item ID**：扩展 ID（32 位），在条目 Package 页面或 `chrome://extensions` 开发者模式中查看。
7. 在服务账号的 **密钥（Keys）** 标签页选择“添加密钥 → 创建新密钥 → JSON”，下载 JSON，压缩成一行后加入 GitHub 仓库 Secrets：

   | 名称 | 内容 |
   | --- | --- |
   | `CWS_SERVICE_ACCOUNT_JSON` | 服务账号 JSON 内容（`jq -c . credentials.json`） |
   | `CWS_PUBLISHER_ID` | Publisher ID |
   | `CWS_ITEM_ID` | 扩展 ID |

   可选：在仓库 Variables 设置 `CWS_PUBLISH_TYPE` 为 `STAGED_PUBLISH`，审核通过后先在后台暂存、再手动发布；默认 `DEFAULT_PUBLISH` 审核通过后直接上线。

8. 之后每次推送 `v*` 标签都会自动上传并提交审核。审核由 Google 侧完成，自动化无法跳过首次审核；版本号必须递增。

> 注意：Chrome Web Store 的旧文档里“获取访问密钥”会要求创建 **OAuth 客户端 ID** 并走 OAuth 刷新令牌流程。本项目的发布脚本使用**服务账号 JSON**，不需要 OAuth 客户端 ID、客户端密钥或刷新令牌，可以直接跳过截图中的步骤。找不到“凭据”页面时，直接访问 <https://console.cloud.google.com/apis/credentials>，并确认页面顶部的项目已选中。

## 商店隐私表单

首次提交时会在「隐私权」页填写以下内容：

- **单一用途**：在 gamemodels3d.com 上把舰名显示为对应游戏客户端的官方本地化名称。插件只在该站点运行，覆盖 World of Warships、World of Warships 中国服务器和 Mir Korabley 分支；World of Warships 分支修正简体中文界面下日本、泛亚战舰的和谐名，Mir Korabley 按站点界面语言显示 Lesta 客户端译名。
- **主机权限理由**：gamemodels3d.com 与 www.gamemodels3d.com 是同一站点的两个主机名，舰名位于页面 DOM、页面标题和页面内嵌的 `_vehicle` / `_messages` 对象中。插件需要在 document_start 注入内容脚本，并在页面主 JavaScript 环境中运行，才能在该站点渲染前替换舰名，并在 3D 查看器重绘后继续修正。插件不访问其它站点，不读取 Cookie、登录信息或表单，不发起网络请求，也不上传数据。
- **数据使用**：勾选「网站内容」，说明只在 gamemodels3d.com 上读取页面文字和页面内嵌的舰船数据用于本地替换，不传输、不存储、不共享；其它类别不勾选。勾选全部 Limited Use 声明。
- **远程代码**：选择「不使用远程代码」。
- **隐私政策**：把仓库根目录的 [PRIVACY.md](../PRIVACY.md) 放到公开可访问的地址（例如公开仓库的 GitHub 页面），将 URL 填入该字段。

## 商店截图

`assets/screenshots/` 下是 1280×800 的 Chrome Web Store 截图，按商店语言分别上传：

| 文件 | 语言 | 内容 |
| --- | --- | --- |
| `store-zh-CN-mk.png` | 简体中文 | Mir Korabley 日本战列舰 |
| `store-zh-CN-wows.png` | 简体中文 | World of Warships 日本驱逐舰 |
| `store-en-mk.png` | English | Mir Korabley Japanese battleships |
| `store-de-mk.png` | Deutsch | Mir Korabley deutsche Schlachtschiffe |
| `store-es-mk.png` | Español | Mir Korabley acorazados alemanes |
| `store-ja-mk.png` | 日本語 | Mir Korabley 日本戦艦 |

重新生成：`pnpm screenshots`（会先构建插件，再打开线上页面截图，需要网络）。

## Greasy Fork 一次性配置

Greasy Fork 没有上传 API，使用官方的“从 URL 导入并自动同步”：

1. 先完成一次 release workflow，让 GitHub 上存在带 `g3d-shipname.user.js` 的 Release。
2. 登录 Greasy Fork，选择发布脚本并从 URL 导入：

   ```text
   https://github.com/<owner>/<repo>/releases/latest/download/g3d-shipname.user.js
   ```

   这个 URL 始终指向最新 Release 中的同名附件。
3. 在脚本管理页的同步设置中选择“自动（定期检查更新并同步）”，保存后手动同步一次。
4. 可选：在 Greasy Fork 的 [webhook 设置页](https://greasyfork.org/users/webhook-info) 获取 webhook URL，添加到 GitHub 仓库的 Webhooks（事件选择 push/release）。这样发布后 Greasy Fork 会立即拉取，不需要等待定期检查。

说明：

- Greasy Fork 会移除脚本里的 `@updateURL` / `@downloadURL`，由 Greasy Fork 自己生成更新地址；直接安装油猴脚本的用户不受影响。
- 定期同步的频率由 Greasy Fork 控制；配置 webhook 可以做到即时。
- 首次导入、同步设置和 webhook 配置都需要在网页上手动完成一次。

## 本地手动发布

- Chrome Web Store：`pnpm build && pnpm package:extension`，在开发者后台手动上传 `dist/g3d-shipname-extension.zip` 并提交审核。
- Greasy Fork：在脚本管理页点击同步或上传新版本。

## 排错

- **401/403**：服务账号没有加入 publisher、JSON 内容不完整、Chrome Web Store API 未启用，或使用了非发布者账号登录的 Google Cloud 项目。
- **400 版本重复**：`package.json` 版本号没有递增，或标签与版本不一致。
- **uploadState 为 IN_PROGRESS**：脚本会自动轮询 `fetchStatus`，等待上传完成。
- **publish 返回警告**：默认允许警告；设置环境变量 `CWS_BLOCK_ON_WARNINGS=true` 可让警告直接失败。
- **Greasy Fork 未更新**：检查同步 URL、标签是否创建了新的 GitHub Release、脚本 `@version` 是否递增。
- **首次发布后商店仍显示旧版本**：Chrome Web Store 审核需要时间，用 `fetchStatus` 或开发者后台查看状态。
- **商店版本正在审核**：标签发布会返回 `You may not edit or publish an item that is in review.`，GitHub Release 和 Greasy Fork 同步源已经生成，不受影响；等审核结束后再发布新版本即可。

## 安全

- 服务账号 JSON 只放在 GitHub Secrets，不要提交到仓库或写进日志。
- 发布 workflow 只在标签推送或手动触发时运行，使用最小 `contents: write` 权限。
- 建议给 `v*` 标签设置分支保护或 tag protection，避免任意提交触发商店发布。

## 参考

- [Chrome Web Store API v2](https://developer.chrome.com/docs/webstore/api/reference/rest)
- [Use the Chrome Web Store API](https://developer.chrome.com/docs/webstore/using-api)
- [Use a service account with the Chrome Web Store API](https://developer.chrome.com/docs/webstore/service-accounts)
- [Chrome Web Store review process](https://developer.chrome.com/docs/webstore/review-process)
- [Greasy Fork API 说明](https://greasyfork.org/help/api)
- [Greasy Fork webhook 设置](https://greasyfork.org/users/webhook-info)
