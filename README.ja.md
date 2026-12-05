# GameModels3D 艦名ローカライズ

[简体中文](README.md) | [繁體中文](README.zh-TW.md) | [English](README.en.md) | [Deutsch](README.de.md) | [Español](README.es.md) | **日本語**

[gamemodels3d.com](https://gamemodels3d.com/) の World of Warships および Mir Korabley ブランチに、ゲームクライアントの公式艦名を表示し、サイトの誤った/未翻訳の艦名を修正します。

| 修正前 | 修正後 |
| --- | --- |
| ![修正前の Mir Korabley 一覧](docs/screenshots/mk-raiju-before.png) | ![修正後の Mir Korabley 一覧](docs/screenshots/mk-raiju-after.png) |

## 機能

- World of Warships と CN サーバーブランチ: 簡体字中国語 UI で、日本・汎アジア艦の CN サーバー独自名を正しい艦名に置き換えます（`鲸` → `大和`、`沈安` → `沈阳`）。
- Mir Korabley: Lesta の艦船インデックスに誤って適用された World of Warships の艦名を修正し（`Tōgasa G` → `HND 雷獣`）、サイトで未翻訳の艦名を補完します。
- Mir Korabley は簡体字中国語・繁体字中国語・英語・ドイツ語・スペイン語・日本語に対応し、サイトの表示言語に追従します。
- 艦船一覧、艦艇詳細、更新履歴、サイト内検索に対応。3D ビューアの再描画後も正しい艦名を維持します。

## インストール

### ユーザースクリプト

1. Tampermonkey または Violentmonkey をインストールします。
2. `dist/g3d-wows-zh.user.js` をブラウザにドラッグするか、新規スクリプトを作成して内容を貼り付けます。

### Chrome 拡張機能

1. `chrome://extensions/` を開き、開発者モードを有効にします。
2. 「パッケージ化されていない拡張機能を読み込む」をクリックし、`dist/extension/` を選択します。
3. Chrome 111 以降が必要です。

艦名データはすべて同梱されており、実行時に外部サービスへアクセスしません。gamemodels3d.com に接続できれば動作します。中国本土でもローカルファイルからオフラインでインストールでき、Chrome ウェブストアや Greasy Fork は不要です。

## 対応範囲

- ブランチ: `/games/worldofwarships/`、`/games/mirkorabley/`（それぞれ `/test` サブブランチを含む）、`/games/wows_china/`
- 艦名の言語はサイトの UI 言語に追従します。World of Warships と CN サーバーブランチは簡体字中国語 UI の日本・汎アジア艦名のみを修正し、Mir Korabley は簡体字中国語・繁体字中国語・英語・ドイツ語・スペイン語・日本語の各言語で表示、それ以外の UI 言語では英語にフォールバックします
- 他のゲームには適用しません

## 既知の制限

- 修正するのは艦名のみです。艦船インデックスの誤りによって表示されるその他のデータ（説明文、モデルなど）は変更しません。
- 同梱データにない艦船は、サイトの表示名のままになります。
- gamemodels3d.com、Wargaming、Lesta Studio、LocalizedKorabli とは無関係です。

## ライセンス

[CC BY-NC-SA 4.0](LICENSE) で公開しています。艦名データの出典と表記については [NOTICE.md](NOTICE.md) をご覧ください。

## 開発

ビルド、テスト、データ更新については [CONTRIBUTING.md](CONTRIBUTING.md) を参照してください。
