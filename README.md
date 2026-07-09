# CODE: Ballistics

## Electron デスクトップ版

```bash
# Electron 開発起動
npm run desktop:dev

# 本番ビルドを Electron で起動
npm run desktop

# Windows 用の unpacked アプリを生成
npm run desktop:pack

# Windows インストーラーを生成
npm run desktop:dist
```

生成物は `release/` に出力されます。

![CODE: Ballistics Logo](https://raw.githubusercontent.com/Negi310/Code-Ballistics/main/src/assets/hero.png)

**CODE: Ballistics** は、弾丸の挙動をJavaScript（DSL）で記述して戦う、1vs1の対戦型コード・シューティングゲームです。

## 🚀 特徴

- **コード・アムニション・システム**: 弾丸の軌道、分裂、追尾ロジックをリアルタイムにプログラミング。
- **空間トポロジーの変容**: 左右の端がつながったループ空間と、時間経過とともに圧縮されるバトルフィールド。
- **リソース・クラッキング**: フィールド上の「リソースボックス」を破壊して武器スロットを解放。
- **オンライン対戦**: Socket.ioによるリアルタイム同期バトル。

## 🛠 テクノロジースタック

- **Frontend**: React + TypeScript + Vite
- **Rendering**: PixiJS (v8)
- **Engine**: 独自開発の CodeEngine (JS-Interpreter / Acorn AST 解析)
- **Networking**: Socket.io
- **Styling**: Vanilla CSS (Custom Cyber Aesthetic)

## 🏃 開発ガイド

### セットアップ

```bash
# 依存関係のインストール
npm install

# 開発サーバーの起動
npm run dev
```

### オンラインサーバー構成

```bash
# PostgreSQL 17 + Fastify API + Caddy を起動
docker compose up --build
```

- `postgres`: PostgreSQL 17。アカウント、戦績、レート、対戦履歴を保存します。
- `server`: Node 22 / Fastify / Socket.IO。コンテナ内部の `3000` で待ち受けます。
- `caddy`: `80` / `443` を受け、`/api/*` と `/socket.io/*` を `server:3000` へ転送します。
- ローカル開発で Docker を使わない場合、`DATABASE_URL` を設定して `npm run server` を起動してください。
- オンライン対戦の勝敗はサーバー側で照合します。敗北自己申告は即時確定し、勝利申告は相手側の一致報告が必要です。

### ビルド

```bash
npm run build
```

## 📜 ライセンス

MIT License
