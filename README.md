# sts2-lens

Slay the Spire 2 のプレイ履歴を可視化・分析して、プレイスキル向上を支援する個人向け
Web サービス。ローカルセーブの `.run`(JSON)を読み込み、キャラクター別の勝率、死因、
デッキ構成、カードピックの傾向などをダッシュボード化する。

## 技術スタック

| 領域 | 採用 |
|---|---|
| ランタイム | Bun(開発) / Cloudflare Workers(本番) |
| バックエンド | Hono + Drizzle ORM |
| データベース | Cloudflare D1(SQLite) |
| オブジェクトストレージ | Cloudflare R2(生 `.run` 保管) |
| フロントエンド | Vite + React 18 + TanStack Router + TanStack Query |
| UI | Tailwind CSS + shadcn/ui + ECharts |
| 共有 | Zod スキーマ / TS 型 / 定数 |
| 認証 | Steam OpenID 2.0 |
| Linter/Formatter | Biome |

## ディレクトリ構成

```
sts2-lens/
├─ packages/
│  ├─ shared/   # Zod スキーマ、TS 型、定数
│  ├─ server/   # Hono + Drizzle (Cloudflare Workers)
│  ├─ web/      # Vite + React SPA
│  └─ ingest/   # .run ファイルを D1 に取り込む CLI
└─ data/
   └─ raw-runs/ # ローカルの .run コピー(gitignore)
```

## 前提条件

- [Bun](https://bun.sh/) ≥ 1.2
- Cloudflare アカウント(本番デプロイ時)
- Steam Web API Key(プロフィール取得に使う、任意)

## セットアップ

```bash
# 依存インストール
bun install

# ローカル .dev.vars を用意(server 用)
cp packages/server/.dev.vars.example packages/server/.dev.vars
# JWT_SECRET, STEAM_API_KEY などを記入

# 開発サーバ起動(Vite + Wrangler を並行起動)
bun dev
```

起動後:
- Web: <http://localhost:5173>
- API: <http://localhost:8787/api/health>

## 開発コマンド

| コマンド | 用途 |
|---|---|
| `bun dev` | Web + API を同時起動 |
| `bun run dev:web` | Vite のみ |
| `bun run dev:server` | Wrangler のみ |
| `bun ingest -- data/raw-runs/*.run` | ローカル D1 に取込 |
| `bun typecheck` | 全パッケージの型チェック |
| `bun lint` | Biome で Lint |
| `bun format` | Biome で整形 |

## データ取込

初期ブートストラップ(CLI 一括):

1. Slay the Spire 2 のセーブから `.run` を `history/` 配下に配置
   - 例: `C:\Users\<name>\AppData\Roaming\SlayTheSpire2\steam\<steamId>\profile1\saves\history`
2. `bun run --filter @sts2-lens/server migrate:local` — ローカル D1 スキーマ作成
3. `bun run --filter @sts2-lens/ingest import` — 全 `.run` を正規化して D1 へ

運用中(Web UI 経由):

- `/upload` ページから `.run` をドラッグ&ドロップで追加
- 原本は R2(`{steamId}/{start_time}.run`)に、派生データは D1 に保存
- パーサを更新した後は `POST /api/uploads/reparse` で R2 から全件再パース

## デプロイ(Cloudflare)

1. **D1 と R2 を作成**(初回のみ)
   ```bash
   cd packages/server
   bun x wrangler d1 create sts2-lens
   bun x wrangler r2 bucket create sts2-lens-runs
   ```
   返ってきた `database_id` を `packages/server/wrangler.toml` の
   `[[d1_databases]].database_id` に貼り替え。

2. **Secret 登録**(コマンド毎に値を聞かれる)
   ```bash
   bun x wrangler secret put JWT_SECRET         # ランダム 32 バイト推奨
   bun x wrangler secret put STEAM_API_KEY       # 任意(プロフィール取得用)
   bun x wrangler secret put ALLOWED_STEAM_IDS   # カンマ区切り SteamID64
   bun x wrangler secret put APP_ORIGIN          # https://<pagesドメイン>
   ```

3. **マイグレーション + API デプロイ**
   ```bash
   bun run --filter @sts2-lens/server migrate:prod
   bun run --filter @sts2-lens/server deploy
   ```

4. **Web (Pages) デプロイ**
   ```bash
   bun run --filter @sts2-lens/web build
   bun x wrangler pages deploy packages/web/dist --project-name sts2-lens-web
   ```
   Pages Functions で `/api/*` を Workers にルーティングするか、もしくは
   Pages 側のカスタム routes で `/api/*` と `/auth/*` を Worker に向ける。

## ライセンス

未定(個人利用を想定)。
