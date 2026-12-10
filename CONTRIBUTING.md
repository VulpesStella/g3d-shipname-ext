# 开发与数据更新

## 环境

- Node.js 20+ 与 pnpm
- 端到端测试需要 Playwright Chromium：`pnpm exec playwright install chromium`
- 本地访问 GitHub raw 需要代理时，设置 `HTTP_PROXY` / `HTTPS_PROXY` 并启用 `NODE_USE_ENV_PROXY=1`（Node.js 24+）
- 刷新 WGC 客户端官方舰名需要 Rust 工具链与 [gc-download](https://github.com/OpenKorabli/gc-download)：`cargo install gc-download --locked`

## 常用命令

```bash
pnpm install
pnpm build-data   # 从 data/ 快照生成 src/generated/names.ts
pnpm build        # 输出 dist/g3d-shipname.user.js 与 dist/extension/
pnpm typecheck    # TypeScript 类型检查
pnpm test         # 单元测试（jsdom）
pnpm e2e          # 对线上页面做端到端检查（需要网络）
pnpm screenshots  # 生成 Chrome Web Store 截图（1280×800，需要网络）

# 发布（需要 Chrome Web Store 凭据，见 docs/RELEASE.md）
pnpm package:extension  # 生成 Chrome Web Store 上传用的 zip
pnpm publish:cws        # 上传并发布到 Chrome Web Store
```

`pnpm typecheck`、`pnpm build` 与 `pnpm test` 会自动执行 `build-data`。

自动发布流程（GitHub Actions、Chrome Web Store、Greasy Fork 同步）见 [docs/RELEASE.md](docs/RELEASE.md)。

README 提供简体中文、英语、德语、西班牙语、日语版本（`README.md`、`README.en.md`、`README.de.md`、`README.es.md`、`README.ja.md`）；改动用户可见内容时请同步更新这些文件。

## 数据快照

- `data/wows/zh-CN.json`：WGC 客户端 `zh_sg`（新加坡简体中文）官方舰名。WGC 的 `zh` 语言包与国服和谐名一致，不能使用。
- `data/lesta/*.json`：LocalizedKorabli 的 live 与 Public Test 仓库舰名，按 Lesta 战舰索引存储；PT 新舰名已合并，同名时以 PT 为准，`publicTest` 元数据记录 PT 来源与版本。
- 快照由脚本生成后提交，译名变化可以直接用 `git diff` 审查。

## 刷新数据

```bash
pnpm fetch-catalog   # 可选：抓取站点战舰目录用于覆盖率检查（写入 .development/）
pnpm fetch-lesta     # 下载 LocalizedKorabli live 与 Public Test 各语言 .po，写入 data/lesta/
pnpm fetch-wows      # 用 gc-download 提取 WGC zh_sg locale，写入 data/wows/
pnpm build-data
pnpm build
```

## 目录结构

```
src/core/       本地化逻辑（URL/语言解析、链接与详情页修补）
src/entry/      油猴脚本与扩展入口
src/extension/  扩展 manifest 与 _locales 文案（多语言名称与描述）
data/wows/      World of Warships 官方简体中文舰名
data/lesta/     Mir Korabley 各语言舰名（live + Public Test）
scripts/        数据抓取、合并与构建脚本
tests/          单元测试
docs/           文档与发布说明（截图、RELEASE.md）
```

## 许可

向本项目提交的代码与数据以 CC BY-NC-SA 4.0 发布，见 LICENSE。
