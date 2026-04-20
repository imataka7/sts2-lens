import { runSchema } from '@sts2-lens/shared';
import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { createDb, schema } from '../db/client';
import type { Env } from '../index';
import { normalizeRunForDb } from '../lib/normalize';
import type { AuthVars } from '../middleware/auth';

const app = new Hono<Env & { Variables: AuthVars }>()
  /** 複数ファイルアップロード: FormData 'files[]' または 'file' */
  .post('/run', async (c) => {
    const steamId = c.get('steamId');
    const form = await c.req.formData();
    const files: File[] = [];
    const pushFile = (e: unknown) => {
      if (e && typeof e === 'object' && 'text' in e && typeof (e as File).text === 'function') {
        files.push(e as File);
      }
    };
    for (const entry of form.getAll('files')) pushFile(entry);
    for (const entry of form.getAll('file')) pushFile(entry);
    if (files.length === 0) return c.json({ error: 'no files' }, 400);

    const db = createDb(c.env.DB);
    const results: {
      filename: string;
      ok: boolean;
      runId?: string;
      error?: string;
    }[] = [];

    for (const file of files) {
      try {
        const text = await file.text();
        const parsed = runSchema.parse(JSON.parse(text));
        const runId = `${steamId}_${parsed.start_time}`;
        const r2Key = `${steamId}/${parsed.start_time}.run`;

        // R2 に原本を保存
        await c.env.RUNS_BUCKET.put(r2Key, text, {
          httpMetadata: { contentType: 'application/json' },
          customMetadata: {
            steamId,
            buildId: parsed.build_id,
            schemaVersion: String(parsed.schema_version ?? ''),
          },
        });

        // 正規化 + D1 投入
        const normalized = normalizeRunForDb(parsed, steamId, r2Key);
        await applyToDb(db, normalized, runId);
        results.push({ filename: file.name, ok: true, runId });
      } catch (err) {
        results.push({
          filename: file.name,
          ok: false,
          error: (err as Error).message,
        });
      }
    }
    return c.json({ results });
  })
  /** R2 を走査して D1 を丸ごと再構築(パーサ更新時など) */
  .post('/reparse', async (c) => {
    const steamId = c.get('steamId');
    const db = createDb(c.env.DB);
    const list = await c.env.RUNS_BUCKET.list({ prefix: `${steamId}/` });
    let ok = 0;
    let bad = 0;
    for (const obj of list.objects) {
      try {
        const body = await c.env.RUNS_BUCKET.get(obj.key);
        if (!body) continue;
        const text = await body.text();
        const parsed = runSchema.parse(JSON.parse(text));
        const runId = `${steamId}_${parsed.start_time}`;
        const normalized = normalizeRunForDb(parsed, steamId, obj.key);
        await applyToDb(db, normalized, runId);
        ok++;
      } catch {
        bad++;
      }
    }
    return c.json({ reparsed: ok, failed: bad, total: list.objects.length });
  });

// D1 は 1 ステートメントあたり 100 の bound parameter が上限。
// カラム数に応じて動的にバッチサイズを決める(余裕持って 90 / columns)。
async function insertBatched<T extends object>(
  db: ReturnType<typeof createDb>,
  // biome-ignore lint/suspicious/noExplicitAny: Drizzle table typing
  table: any,
  rows: T[],
) {
  if (rows.length === 0) return;
  const first = rows[0];
  if (!first) return;
  const cols = Object.keys(first).length;
  const batch = Math.max(1, Math.floor(90 / cols));
  for (let i = 0; i < rows.length; i += batch) {
    const slice = rows.slice(i, i + batch);
    await db.insert(table).values(slice).run();
  }
}

async function applyToDb(
  db: ReturnType<typeof createDb>,
  n: ReturnType<typeof normalizeRunForDb>,
  runId: string,
) {
  await db.delete(schema.finalRelics).where(eq(schema.finalRelics.runId, runId));
  await db.delete(schema.finalDeck).where(eq(schema.finalDeck.runId, runId));
  await db.delete(schema.eventChoices).where(eq(schema.eventChoices.runId, runId));
  await db.delete(schema.relicEvents).where(eq(schema.relicEvents.runId, runId));
  await db.delete(schema.cardEvents).where(eq(schema.cardEvents.runId, runId));
  await db.delete(schema.cardChoices).where(eq(schema.cardChoices.runId, runId));
  await db.delete(schema.rooms).where(eq(schema.rooms.runId, runId));
  await db.delete(schema.mapPoints).where(eq(schema.mapPoints.runId, runId));
  await db.delete(schema.runs).where(eq(schema.runs.id, runId));

  await db.insert(schema.runs).values(n.run).run();
  await insertBatched(db, schema.mapPoints, n.mapPoints);
  await insertBatched(db, schema.rooms, n.rooms);
  await insertBatched(db, schema.cardChoices, n.cardChoices);
  await insertBatched(db, schema.cardEvents, n.cardEvents);
  await insertBatched(db, schema.relicEvents, n.relicEvents);
  await insertBatched(db, schema.eventChoices, n.eventChoices);
  await insertBatched(db, schema.finalDeck, n.finalDeck);
  await insertBatched(db, schema.finalRelics, n.finalRelics);
}

export default app;
