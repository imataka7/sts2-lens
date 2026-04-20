import { zValidator } from '@hono/zod-validator';
import { and, desc, eq, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { createDb, schema } from '../db/client';
import type { Env } from '../index';

const listQuery = z.object({
  character: z.string().optional(),
  win: z.enum(['true', 'false']).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});

const app = new Hono<Env>()
  .get('/', zValidator('query', listQuery), async (c) => {
    const q = c.req.valid('query');
    const db = createDb(c.env.DB);

    const conds = [] as ReturnType<typeof eq>[];
    if (q.character) conds.push(eq(schema.runs.character, q.character));
    if (q.win !== undefined) conds.push(eq(schema.runs.win, q.win === 'true'));
    const whereExpr = conds.length > 0 ? and(...conds) : undefined;

    const rows = await db
      .select({
        id: schema.runs.id,
        character: schema.runs.character,
        ascension: schema.runs.ascension,
        win: schema.runs.win,
        wasAbandoned: schema.runs.wasAbandoned,
        startTime: schema.runs.startTime,
        runTime: schema.runs.runTime,
        floorsReached: schema.runs.floorsReached,
        killedByEncounter: schema.runs.killedByEncounter,
        buildId: schema.runs.buildId,
      })
      .from(schema.runs)
      .where(whereExpr)
      .orderBy(desc(schema.runs.startTime))
      .limit(q.limit)
      .offset(q.offset)
      .all();

    const total = await db
      .select({ c: sql<number>`COUNT(*)`.as('c') })
      .from(schema.runs)
      .where(whereExpr)
      .get();

    return c.json({ runs: rows, total: Number(total?.c ?? 0) });
  })
  .get('/:id', async (c) => {
    const id = c.req.param('id');
    const db = createDb(c.env.DB);
    const run = await db.select().from(schema.runs).where(eq(schema.runs.id, id)).get();
    if (!run) return c.json({ error: 'not found' }, 404);

    const [mapPoints, rooms, cardEvents, relicEvents, cardChoices, finalDeck, finalRelics] =
      await Promise.all([
        db
          .select()
          .from(schema.mapPoints)
          .where(eq(schema.mapPoints.runId, id))
          .orderBy(schema.mapPoints.ordinal)
          .all(),
        db.select().from(schema.rooms).where(eq(schema.rooms.runId, id)).all(),
        db
          .select()
          .from(schema.cardEvents)
          .where(eq(schema.cardEvents.runId, id))
          .orderBy(schema.cardEvents.floor)
          .all(),
        db
          .select()
          .from(schema.relicEvents)
          .where(eq(schema.relicEvents.runId, id))
          .orderBy(schema.relicEvents.floor)
          .all(),
        db
          .select()
          .from(schema.cardChoices)
          .where(eq(schema.cardChoices.runId, id))
          .orderBy(schema.cardChoices.floor)
          .all(),
        db.select().from(schema.finalDeck).where(eq(schema.finalDeck.runId, id)).all(),
        db.select().from(schema.finalRelics).where(eq(schema.finalRelics.runId, id)).all(),
      ]);

    return c.json({
      run,
      mapPoints,
      rooms,
      cardEvents,
      relicEvents,
      cardChoices,
      finalDeck,
      finalRelics,
    });
  });

export default app;
