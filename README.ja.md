# GameModels3D 艦名ローカライズ

[简体中文](README.md) | [English](README.en.md) | [Deutsch](README.de.md) | [Español](README.es.md) | **日本語**

[gamemodels3d.com](https://gamemodels3d.com/) の Mir Korabley ブランチに、ゲームクライアントの公式艦名を表示し、サイトが誤って表示している/未翻訳の艦名を修正します。

| 修正前 | 修正後 |
| --- | --- |
| ![修正前の Mir Korabley 一覧](docs/screenshots/mk-raiju-before.png) | ![修正後の Mir Korabley 一覧](docs/screenshots/mk-raiju-after.png) |

## 機能

- Lesta の艦艇インデックスに誤って適用された World of Warships の艦名を修正し（`Tōgasa G` → `HND 雷獣`）、サイトで未翻訳の艦名を補完します。
- 簡体字中国語・繁体字中国語・英語・ドイツ語・スペイン語・日本語の艦名に対応し、サイトの表示言語に追従します。
- Mir Korabley Public Test の艦名（Joffre、Tonnerre、Foudre、Hijiri、Qingdi）を収録し、テストサーバーのページにも対応します。
- 艦艇一覧、艦艇詳細、更新履歴、サイト内検索に対応。3D ビューアの再描画後も正しい艦名を維持します。

## インストール

### ユーザースクリプト

1. Tampermonkey または Violentmonkey をインストールします。
2. `dist/g3d-shipname.user.js` をブラウザにドラッグするか、新規スクリプトを作成して内容を貼り付けます。

### Chrome 拡張機能

1. `chrome://extensions/` を開き、開発者モードを有効にします。
2. 「パッケージ化されていない拡張機能を読み込む」をクリックし、`dist/extension/` を選択します。
3. Chrome 111 以降が必要です。

## 対応範囲

- ブランチ: `/games/mirkorabley/`（`/test` サブブランチを含む）
- 艦名の言語はサイトの UI 言語に追従し、それ以外の UI 言語では英語を使用します

## 補足

- 修正するのは艦名のみです。艦艇インデックスの誤りによって表示されるその他のデータ（説明文、モデルなど）は変更しません。
- 同梱データにない艦艇は、サイトの表示名のままになります。
- gamemodels3d.com、Wargaming、Lesta Studio、LocalizedKorabli とは無関係です。

## クレジット

- 以前の [GameModels3D 艦名修正ユーザースクリプト](https://greasyfork.org/zh-CN/scripts/555597)（Samodeus）が問題の特定と艦艇インデックスの初期資料を提供しました。
- [LocalizedKorabli](https://github.com/LocalizedKorabli) が Mir Korabley の艦名データを提供しています。

## ライセンス

[CC BY-NC-SA 4.0](LICENSE) で公開しています。艦名データの出典と表記については [NOTICE.md](NOTICE.md) をご覧ください。プライバシーポリシーは [PRIVACY.md](PRIVACY.md) にあります。

## 開発

ビルド、テスト、データ更新については [CONTRIBUTING.md](CONTRIBUTING.md) を参照してください。
