# CLAUDE.md

このリポジトリで作業する Claude への指針。プロジェクト概要・セットアップは @README.md、
フェーズ計画は `/home/cuda2/.claude/plans/readme-md-claude-md-wild-haven.md` 参照。

Phase 1〜6 実装済み、デプロイ前。残タスク = Cloudflare 本番 D1/R2 作成 + `wrangler deploy`。

## 要点

- **モノレポ**(Bun workspaces): `packages/{shared,server,web,ingest}`
- **サーバ**は Hono on Cloudflare Workers、**フロント**は Vite + React SPA(SSR なし)
- **DB** は Drizzle + D1、**生 .run** は R2 に保管(canonical source)
- 認証は **Steam OpenID 2.0** を Hono で自前実装

## コマンド

```bash
bun dev                                                      # Web + API 同時起動
bun run --filter @sts2-lens/server dev                       # Wrangler のみ(:8787)
bun run --filter @sts2-lens/web dev                          # Vite のみ(:5173)
bun run --filter @sts2-lens/ingest import                    # ローカル D1 に history/ を取込
bun run --filter @sts2-lens/server migrate:local             # D1 マイグレーション(ローカル)
bun x --cwd packages/server drizzle-kit generate --name foo  # スキーマ変更後の新マイグレ生成
bun x --cwd packages/server wrangler d1 execute DB --local --command "SELECT ..."
bun typecheck                                                # 全パッケージ tsc
bun lint                                                     # Biome check
bun format                                                   # Biome format
```

## コーディング規約

- **TypeScript strict + `noUncheckedIndexedAccess`**。`any` は `biome.json` で warn
- **import は `verbatimModuleSyntax`**。型は `import type` で書く
- **クォート**: シングル、**末尾カンマ**: all、**インデント**: 2スペース(Biome 管理)
- **エラー処理**: Worker では `c.json({error}, status)` で返す。throw しない
- **DB アクセス**: Drizzle のクエリビルダを使用、生 SQL は集計時のみ
- **時刻**: Unix epoch 秒で保持(STS2 の `start_time` に合わせる)

## アーキテクチャ上の慣習

- **Zod スキーマは `packages/shared` に一元化**。server/web 両方から同じスキーマを参照
- **Hono RPC**: `packages/server/src/index.ts` で `AppType` を export、
  web 側は `packages/web/src/lib/api.ts` の `hc<AppType>()` 経由でのみ呼ぶ
- **Zod は `.passthrough()` を基本に**。STS2 は EA でフィールドが増減しうる
- **R2 キー設計**: `{steamId}/{start_time}.run`。D1 の `runs.r2_key` で相互参照
- **許可リスト**: `ALLOWED_STEAM_IDS`(wrangler.toml or 本番 secret)で制御

## 意図的にやらないこと

- **Next.js / SSR / RSC**: ダッシュボード用途で不要、Workers と噛み合わせが悪い
- **Prisma**: D1 なら Drizzle を使う
- **ESLint / Prettier**: Biome 一本
- **外部 OpenID ライブラリ**: Steam は OpenID 2.0(OIDC でない)ため自前実装
- **Cloudflare Access**: Steam ログインと両立不可

## データ取扱い

- `history/` は SteamID 由来のプレイ履歴。**コミット禁止**(`.gitignore` 済み)
- `.dev.vars` は絶対にコミットしない(JWT_SECRET、STEAM_API_KEY)
- 本番 secret は `wrangler secret put` で登録

## D1 パラメータ上限の罠

D1 は 1 ステートメントあたり 100 bound parameters まで。
Drizzle の `insert().values([...])` を大量行で呼ぶと "too many SQL variables" で失敗する。
`packages/server/src/routes/uploads.ts` の `insertBatched` を参考に
カラム数に応じたバッチ分割(90/columns)を必ず行う。
