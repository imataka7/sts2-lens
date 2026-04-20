import { zValidator } from '@hono/zod-validator';
import { and, eq, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { createDb, schema } from '../db/client';
import type { Env } from '../index';

const charFilter = z.object({
  character: z.string().optional(),
});

const app = new Hono<Env>()
  /**
   * 階層×ダメージのヒートマップ用データ
   * 各 (character × floor) バケットで平均ダメージと勝利率を返す
   */
  .get('/heatmap', zValidator('query', charFilter), async (c) => {
    const { character } = c.req.valid('query');
    const db = createDb(c.env.DB);
    const conds = character ? [eq(schema.runs.character, character)] : [];
    const rows = await db
      .select({
        character: schema.runs.character,
        floor: schema.mapPoints.ordinal,
        avgDamage: sql<number>`AVG(${schema.mapPoints.damageTaken})`.as('avg_damage'),
        samples: sql<number>`COUNT(*)`.as('samples'),
      })
      .from(schema.mapPoints)
      .innerJoin(schema.runs, eq(schema.runs.id, schema.mapPoints.runId))
      .where(conds.length > 0 ? and(...conds) : undefined)
      .groupBy(schema.runs.character, schema.mapPoints.ordinal)
      .all();
    return c.json({
      cells: rows.map((r) => ({
        character: r.character,
        floor: Number(r.floor),
        avgDamage: Number(r.avgDamage ?? 0),
        samples: Number(r.samples),
      })),
    });
  })
  /**
   * カードピック率(勝敗別): 選択肢に出た回数と、選ばれた回数、選ばれた時の勝率
   */
  .get('/card-picks', zValidator('query', charFilter), async (c) => {
    const { character } = c.req.valid('query');
    const db = createDb(c.env.DB);
    const conds = character ? [eq(schema.runs.character, character)] : [];
    const rows = await db
      .select({
        cardId: schema.cardChoices.cardId,
        offered: sql<number>`COUNT(*)`.as('offered'),
        picked: sql<number>`SUM(${schema.cardChoices.wasPicked})`.as('picked'),
        winsWhenPicked:
          sql<number>`SUM(CASE WHEN ${schema.cardChoices.wasPicked} = 1 AND ${schema.runs.win} = 1 THEN 1 ELSE 0 END)`.as(
            'wins_when_picked',
          ),
      })
      .from(schema.cardChoices)
      .innerJoin(schema.runs, eq(schema.runs.id, schema.cardChoices.runId))
      .where(conds.length > 0 ? and(...conds) : undefined)
      .groupBy(schema.cardChoices.cardId)
      .having(sql`COUNT(*) >= 3`)
      .orderBy(sql`offered DESC`)
      .limit(200)
      .all();
    return c.json({
      cards: rows.map((r) => {
        const offered = Number(r.offered);
        const picked = Number(r.picked ?? 0);
        return {
          cardId: r.cardId,
          offered,
          picked,
          pickRate: offered > 0 ? picked / offered : 0,
          winsWhenPicked: Number(r.winsWhenPicked ?? 0),
          winRateWhenPicked: picked > 0 ? Number(r.winsWhenPicked ?? 0) / picked : 0,
        };
      }),
    });
  });

export default app;
