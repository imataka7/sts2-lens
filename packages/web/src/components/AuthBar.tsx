import { loginWithSteam, logout, useMe } from '../lib/auth';

export function AuthBar() {
  const { data, isLoading } = useMe();
  if (isLoading) return null;
  if (!data?.user) {
    return (
      <button
        type="button"
        onClick={loginWithSteam}
        className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium hover:bg-blue-500"
      >
        Sign in with Steam
      </button>
    );
  }
  const u = data.user;
  return (
    <div className="flex items-center gap-3">
      {u.avatarUrl && <img src={u.avatarUrl} alt="" className="h-7 w-7 rounded" />}
      <span className="text-sm text-slate-300">{u.personaName ?? u.steamId}</span>
      <button
        type="button"
        onClick={logout}
        className="text-xs text-slate-400 hover:text-slate-200"
      >
        logout
      </button>
    </div>
  );
}
