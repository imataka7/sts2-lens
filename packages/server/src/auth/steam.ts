/**
 * Steam OpenID 2.0 implementation.
 * Steam は未だに OpenID 2.0 を使っており、OIDC/OAuth2 ライブラリは使えない。
 * フローは単純:
 *   1. /auth/steam → Steam のログインページへリダイレクト
 *   2. 戻ってきた URL の openid.claimed_id から SteamID64 を抽出
 *   3. Steam の openid エンドポイントに `mode=check_authentication` で POST して検証
 *   4. is_valid:true が返れば本物
 */

const STEAM_OPENID_URL = 'https://steamcommunity.com/openid/login';
const CLAIMED_ID_RE = /^https?:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/;

/** Steam ログインページへの URL を組み立てる */
export function buildSteamLoginUrl(appOrigin: string): string {
  const returnTo = `${appOrigin}/auth/steam/callback`;
  const params = new URLSearchParams({
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'checkid_setup',
    'openid.return_to': returnTo,
    'openid.realm': appOrigin,
    'openid.identity': 'http://specs.openid.net/auth/2.0/identifier_select',
    'openid.claimed_id': 'http://specs.openid.net/auth/2.0/identifier_select',
  });
  return `${STEAM_OPENID_URL}?${params.toString()}`;
}

/**
 * OpenID コールバックを検証し、成功時に SteamID64 を返す。
 * Steam に対して同じクエリパラメータを `mode=check_authentication` で送り直し、
 * レスポンスの `is_valid:true` を確認する。
 */
export async function verifySteamCallback(searchParams: URLSearchParams): Promise<string> {
  const claimedId = searchParams.get('openid.claimed_id');
  if (!claimedId) throw new Error('missing openid.claimed_id');
  const match = CLAIMED_ID_RE.exec(claimedId);
  if (!match) throw new Error(`unexpected claimed_id: ${claimedId}`);
  const steamId = match[1];
  if (!steamId) throw new Error('no steamId from claimed_id');

  // Steam に同じパラメータ一式を返して verify
  const verifyParams = new URLSearchParams();
  for (const [k, v] of searchParams) verifyParams.append(k, v);
  verifyParams.set('openid.mode', 'check_authentication');

  const res = await fetch(STEAM_OPENID_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: verifyParams.toString(),
  });
  const text = await res.text();
  if (!/is_valid\s*:\s*true/i.test(text)) {
    throw new Error(`steam verification failed: ${text.slice(0, 200)}`);
  }
  return steamId;
}

/** Steam Web API でプロフィール取得(API Key 未設定なら null) */
export async function fetchSteamProfile(
  steamId: string,
  apiKey: string | undefined,
): Promise<{ personaName: string | null; avatarUrl: string | null }> {
  if (!apiKey) return { personaName: null, avatarUrl: null };
  const url = `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${apiKey}&steamids=${steamId}`;
  const res = await fetch(url);
  if (!res.ok) return { personaName: null, avatarUrl: null };
  const json = (await res.json()) as {
    response?: { players?: Array<{ personaname?: string; avatarfull?: string }> };
  };
  const p = json.response?.players?.[0];
  return {
    personaName: p?.personaname ?? null,
    avatarUrl: p?.avatarfull ?? null,
  };
}
