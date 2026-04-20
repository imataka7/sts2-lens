import { CHARACTERS } from '@sts2-lens/shared';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { requireAuth } from './middleware/auth';
import analysisRoutes from './routes/analysis';
import authRoutes from './routes/auth';
import runsRoutes from './routes/runs';
import statsRoutes from './routes/stats';
import uploadsRoutes from './routes/uploads';

export type Env = {
  Bindings: {
    DB: D1Database;
    RUNS_BUCKET: R2Bucket;
    ALLOWED_STEAM_IDS: string;
    JWT_SECRET: string;
    APP_ORIGIN?: string;
    STEAM_API_KEY?: string;
  };
};

const app = new Hono<Env>()
  .use(
    '/api/*',
    cors({
      origin: (origin) => origin ?? '',
      credentials: true,
    }),
  )
  // 公開エンドポイント
  .get('/api/health', (c) =>
    c.json({
      status: 'ok',
      service: 'sts2-lens-server',
      characters: CHARACTERS,
    }),
  )
  .route('/auth', authRoutes)
  // 保護されたエンドポイント
  .use('/api/runs/*', requireAuth)
  .use('/api/stats/*', requireAuth)
  .use('/api/analysis/*', requireAuth)
  .use('/api/uploads/*', requireAuth)
  .route('/api/runs', runsRoutes)
  .route('/api/stats', statsRoutes)
  .route('/api/analysis', analysisRoutes)
  .route('/api/uploads', uploadsRoutes);

export type AppType = typeof app;
export default app;
