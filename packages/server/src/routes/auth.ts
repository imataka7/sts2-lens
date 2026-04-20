import { and, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { COOKIE_NAME, issueSession, verifySession } from '../auth/jwt';
import { buildSteamLoginUrl, fetchSteamProfile, verifySteamCallback } from '../auth/steam';
import { createDb, schema } from '../db/client';
import type { Env } from '../index';

function isAllowed(env: Env['Bindings'], steamId: string): boolean {
  const list = (env.ALLOWED_STEAM_IDS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return list.includes(steamId);
}

const app = new Hono<Env>()
  .get('/steam', (c) => {
    const origin = c.env.APP_ORIGIN ?? 'http://localhost:5173';
    return c.redirect(buildSteamLoginUrl(origin));
  })
  .get('/steam/callback', async (c) => {
    const url = new URL(c.req.url);
    try {
      const steamId = await verifySteamCallback(url.searchParams);
      if (!isAllowed(c.env, steamId)) {
        return c.json({ error: 'not authorized', steamId }, 403);
      }

      const profile = await fetchSteamProfile(steamId, c.env.STEAM_API_KEY);
      const db = createDb(c.env.DB);
      const existing = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.steamId, steamId))
        .get();
      if (existing) {
        await db
          .update(schema.users)
          .set({
            personaName: profile.personaName ?? existing.personaName,
            avatarUrl: profile.avatarUrl ?? existing.avatarUrl,
            lastLoginAt: Math.floor(Date.now() / 1000),
          })
          .where(eq(schema.users.steamId, steamId))
          .run();
      } else {
        await db
          .insert(schema.users)
          .values({
            steamId,
            personaName: profile.personaName,
            avatarUrl: profile.avatarUrl,
            createdAt: Math.floor(Date.now() / 1000),
            lastLoginAt: Math.floor(Date.now() / 1000),
          })
          .run();
      }

      const token = await issueSession(steamId, c.env.JWT_SECRET);
      const isDev = c.env.APP_ORIGIN?.startsWith('http://') ?? true;
      setCookie(c, COOKIE_NAME, token, {
        path: '/',
        httpOnly: true,
        sameSite: 'Lax',
        secure: !isDev,
        maxAge: 60 * 60 * 24 * 30,
      });
      return c.redirect(c.env.APP_ORIGIN ?? 'http://localhost:5173');
    } catch (err) {
      console.error('steam callback error:', err);
      return c.json({ error: (err as Error).message }, 400);
    }
  })
  .post('/logout', (c) => {
    deleteCookie(c, COOKIE_NAME, { path: '/' });
    return c.json({ ok: true });
  })
  .get('/me', async (c) => {
    const token = getCookie(c, COOKIE_NAME);
    if (!token) return c.json({ user: null });
    const payload = await verifySession(token, c.env.JWT_SECRET);
    if (!payload) return c.json({ user: null });
    const db = createDb(c.env.DB);
    const user = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.steamId, payload.sub))
      .get();
    return c.json({ user });
  });

export default app;
