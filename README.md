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

デスクトップ版からTailscale上のオンラインサーバーを利用する場合は、起動前に接続先を指定します。指定時はDBのないローカル組み込みserverを起動せず、同一originでCookie認証できるようサーバー配信画面を開きます。

```powershell
$env:CODE_BALLISTICS_SERVER_URL='http://100.80.180.68'
npm run desktop
```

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

Docker Engine、Docker Compose v2、Tailscale がインストール済みのサーバーを前提とします。
フロントエンドもコンテナ内でビルドされるため、ホスト側で `npm install` や `npm run build` を行う必要はありません。

#### 初回起動（Linuxサーバー）

```bash
# fresh clone から設定ファイルを作成
cp .env.example .env

# URLに安全なランダムパスワードを生成し、.env の POSTGRES_PASSWORD に設定
openssl rand -hex 32

# TAILSCALE_IP がこのサーバー自身の値であることを確認
tailscale ip -4

# 設定検証、イメージ作成、バックグラウンド起動
docker compose config
docker compose build --pull
docker compose up -d --wait

# 稼働確認
docker compose ps
curl --fail http://100.80.180.68/health
```

`100.80.180.68` は `.env` の `TAILSCALE_IP` に設定した値へ読み替えてください。`.env` はGit管理対象外です。
パスワードには、接続URL内でエスケープを必要としない `openssl rand -hex 32` のような英数字を使用してください。
MagicDNS名でもアクセスする場合は、`CORS_ORIGIN` にIPとホスト名の両方をカンマ区切りで指定します（例: `http://100.80.180.68,http://minecraft-server.example.ts.net`）。

Windows / PowerShellで設定ファイルとパスワードを用意する場合は次のコマンドを使用できます。

```powershell
Copy-Item .env.example .env
$passwordBytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($passwordBytes)
$passwordBytes.ForEach({ $_.ToString('x2') }) -join ''
notepad .env
```

#### 更新

初回デプロイ後は、Compose project名とPostgreSQL volumeを維持するため、同じディレクトリからComposeを実行してください。
平文パスワードを含んでいた旧構成から初めて更新する場合は、サービスを作り直す前に次の移行を一度だけ行います。

```bash
git pull --ff-only
test -f .env || cp .env.example .env
# POSTGRES_PASSWORD、TAILSCALE_IP、CORS_ORIGINを編集

# 新しいパスワードを対話入力する（コマンド履歴には残らない）
docker compose exec postgres psql -U code_ballistics -d postgres -c '\password code_ballistics'
```

対話入力した値と `.env` の `POSTGRES_PASSWORD` を一致させてから、下記の `config` 以降を実行します。
以後の通常更新は次の手順です。

```bash
git pull --ff-only
docker compose config
docker compose build --pull
docker compose up -d --wait --remove-orphans
curl --fail http://100.80.180.68/health
```

- `postgres`: PostgreSQL 17。アカウント、戦績、レート、対戦履歴を永続volumeに保存します。
- `server`: Node 22 / Fastify / Socket.IO。HTTPとDBクエリの両方をCompose healthcheckで確認します。
- `caddy`: React/Viteのビルド成果物をイメージ内に保持し、APIとSocket.IOを`server:3000`へ転送します。
- 全サービスは異常終了・ホスト再起動後に復旧し、DockerのJSONログは1サービス最大約30MBにローテーションされます。
- Caddyのポート80は `.env` のTailscale IPv4アドレスにだけbindされます。起動前にTailscaleが接続済みである必要があります。
- 旧構成の `tls internal` と443公開は、実機でTLSハンドシェイクに失敗していたため削除しました。Tailnet内の通信はTailscaleが暗号化します。ブラウザレベルのHTTPSも必要な場合は、別途Tailscale Serveまたは信頼可能な証明書を設定してください。
- Tailscale ServeなどでHTTPS化する場合は、`CORS_ORIGIN`をHTTPSのURLへ変更し、`.env`の`COOKIE_SECURE=true`も設定してください。
- `docker compose down` ではDB volumeを保持します。`docker compose down -v` は全DBデータを削除するため、使用しないでください。
- ログ確認は `docker compose logs --tail=200 -f`、停止せず状態だけ確認する場合は `docker compose ps` を使用します。
- ローカル開発で Docker を使わない場合、`DATABASE_URL` を設定して `npm run server` を起動してください。
- オンライン対戦では、サーバーが参加者・イベント形式・発射順序を検証し、敗北自己申告または両者の一致したKO報告で勝敗を確定します。

#### 現在の同期モデルの制約

物理演算と当たり判定は各クライアントで実行され、サーバーはイベント中継と結果照合を担当します。乱数seedと発射順序は同期しますが、完全なサーバー権威型ではないため、改造クライアントによる位置・HP・スロット解放の偽装を完全には防げません。特に、実際に敗北した改造クライアントが偽のself-winを報告すると、正規クライアントの勝利報告と衝突してdisputed drawになり、片側の報告だけでもtimeout drawになるため、lossをdrawへ逃がせる余地があります。競技性や不正対策が必要な運用では、入力だけを受け取ってサーバー側で固定tickシミュレーションする方式への移行が必要です。

対戦開始はサーバー時刻との差分から共通delayを計算しますが、双方のrenderer初期化完了を待つready barrierはありません。パケット受信や初期化がdelayを超えると、各端末がfixed tickを開始する時点に差が生じます。また、瞬断後の`match_resumed`はtransportと対戦メタデータを復旧するだけで、弾・HP・資源などのphysics snapshotを再同期しません。長い瞬断では両クライアントの状態が乖離し得ます。二段階ready/startプロトコルと、サーバー権威シミュレーションまたは定期snapshot同期は別途設計が必要です。

### ビルド

```bash
npm run build
```

## 📜 ライセンス

MIT License
