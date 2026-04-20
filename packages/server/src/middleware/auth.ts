import { getCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { COOKIE_NAME, verifySession } from '../auth/jwt';
import type { Env } from '../index';

export type AuthVars = {
  steamId: string;
};

/** JWT cookie を検証し、許可リストに居れば c.set('steamId', ...) する */
export const requireAuth = createMiddleware<Env & { Variables: AuthVars }>(async (c, next) => {
  const token = getCookie(c, COOKIE_NAME);
  if (!token) return c.json({ error: 'unauthorized' }, 401);
  const payload = await verifySession(token, c.env.JWT_SECRET);
  if (!payload) return c.json({ error: 'invalid session' }, 401);

  const list = (c.env.ALLOWED_STEAM_IDS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (!list.includes(payload.sub)) return c.json({ error: 'forbidden' }, 403);

  c.set('steamId', payload.sub);
  await next();
});
