import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { CHARACTERS } from '@sts2-lens/shared';

export type Env = {
  Bindings: {
    // DB: D1Database;
    // RUNS_BUCKET: R2Bucket;
    ALLOWED_STEAM_IDS: string;
  };
};

const app = new Hono<Env>()
  .use(
    '/api/*',
    cors({
      origin: ['http://localhost:5173'],
      credentials: true,
    }),
  )
  .get('/api/health', (c) =>
    c.json({
      status: 'ok',
      service: 'sts2-lens-server',
      characters: CHARACTERS,
    }),
  );

export type AppType = typeof app;
export default app;
