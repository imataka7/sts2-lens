import type { AppType } from '@sts2-lens/server';
import { hc } from 'hono/client';

export const api = hc<AppType>('/', {
  init: { credentials: 'include' },
});
