import { desc, eq, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { createDb, schema } from '../db/client';
import type { Env } from '../index';

const app = new Hono<Env>()
  // キャラ別勝率
  .get('/characters', async (c) => {
    const db = createDb(c.env.DB);
    const rows = await db
      .select({
        character: schema.runs.character,
        runs: sql<number>`COUNT(*)`.as('runs'),
        wins: sql<number>`SUM(${schema.runs.win})`.as('wins'),
        avgFloors: sql<number>`AVG(${schema.runs.floorsReached})`.as('avg_floors'),
      })
      .from(schema.runs)
      .groupBy(schema.runs.character)
      .all();
    return c.json({
      characters: rows.map((r) => ({
        character: r.character,
        runs: Number(r.runs),
        wins: Number(r.wins ?? 0),
        winRate: Number(r.runs) > 0 ? Number(r.wins ?? 0) / Number(r.runs) : 0,
        avgFloors: Number(r.avgFloors ?? 0),
      })),
    });
  })
  // 死因ランキング
  .get('/deaths', async (c) => {
    const db = createDb(c.env.DB);
    const rows = await db
      .select({
        encounter: schema.runs.killedByEncounter,
        count: sql<number>`COUNT(*)`.as('count'),
      })
      .from(schema.runs)
      .where(sql`${schema.runs.win} = 0 AND ${schema.runs.wasAbandoned} = 0`)
      .groupBy(schema.runs.killedByEncounter)
      .orderBy(desc(sql`count`))
      .limit(15)
      .all();
    return c.json({
      deaths: rows.map((r) => ({ encounter: r.encounter, count: Number(r.count) })),
    });
  })
  // アセンション別勝率
  .get('/ascension', async (c) => {
    const db = createDb(c.env.DB);
    const rows = await db
      .select({
        ascension: schema.runs.ascension,
        runs: sql<number>`COUNT(*)`.as('runs'),
        wins: sql<number>`SUM(${schema.runs.win})`.as('wins'),
      })
      .from(schema.runs)
      .groupBy(schema.runs.ascension)
      .orderBy(schema.runs.ascension)
      .all();
    return c.json({
      ascension: rows.map((r) => ({
        ascension: Number(r.ascension),
        runs: Number(r.runs),
        wins: Number(r.wins ?? 0),
        winRate: Number(r.runs) > 0 ? Number(r.wins ?? 0) / Number(r.runs) : 0,
      })),
    });
  })
  // 全体サマリ
  .get('/summary', async (c) => {
    const db = createDb(c.env.DB);
    const row = await db
      .select({
        total: sql<number>`COUNT(*)`.as('total'),
        wins: sql<number>`SUM(${schema.runs.win})`.as('wins'),
        abandoned: sql<number>`SUM(${schema.runs.wasAbandoned})`.as('abandoned'),
        avgRunTime: sql<number>`AVG(${schema.runs.runTime})`.as('avg_run_time'),
      })
      .from(schema.runs)
      .get();
    return c.json({
      total: Number(row?.total ?? 0),
      wins: Number(row?.wins ?? 0),
      losses: Number(row?.total ?? 0) - Number(row?.wins ?? 0) - Number(row?.abandoned ?? 0),
      abandoned: Number(row?.abandoned ?? 0),
      avgRunTime: Number(row?.avgRunTime ?? 0),
    });
  });

export default app;
