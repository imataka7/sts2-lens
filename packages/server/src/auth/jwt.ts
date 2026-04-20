import { sign, verify } from 'hono/jwt';

export type SessionPayload = {
  sub: string; // steamId
  exp: number;
};

const COOKIE_NAME = 'sts2_session';
const SESSION_TTL_SEC = 60 * 60 * 24 * 30; // 30 日

export async function issueSession(steamId: string, secret: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  return sign({ sub: steamId, exp } satisfies SessionPayload, secret, 'HS256');
}

export async function verifySession(token: string, secret: string): Promise<SessionPayload | null> {
  try {
    const payload = (await verify(token, secret, 'HS256')) as SessionPayload;
    if (typeof payload.sub !== 'string') return null;
    return payload;
  } catch {
    return null;
  }
}

export function sessionCookieOptions(isDev: boolean): string {
  return ['Path=/', 'HttpOnly', 'SameSite=Lax', isDev ? '' : 'Secure', `Max-Age=${SESSION_TTL_SEC}`]
    .filter(Boolean)
    .join('; ');
}

export { COOKIE_NAME };
