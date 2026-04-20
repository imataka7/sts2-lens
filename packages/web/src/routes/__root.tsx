import { Link, Outlet, createRootRoute } from '@tanstack/react-router';
import { AuthBar } from '../components/AuthBar';
import { loginWithSteam, useMe } from '../lib/auth';

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  const { data, isLoading } = useMe();
  const authed = !!data?.user;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/50">
        <nav className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3">
          <Link to="/" className="text-lg font-semibold tracking-tight">
            sts2-lens
          </Link>
          <Link
            to="/"
            activeProps={{ className: 'text-emerald-400' }}
            className="text-sm text-slate-400 hover:text-slate-100"
          >
            Dashboard
          </Link>
          <Link
            to="/runs"
            activeProps={{ className: 'text-emerald-400' }}
            className="text-sm text-slate-400 hover:text-slate-100"
          >
            Runs
          </Link>
          <Link
            to="/heatmap"
            activeProps={{ className: 'text-emerald-400' }}
            className="text-sm text-slate-400 hover:text-slate-100"
          >
            Heatmap
          </Link>
          <Link
            to="/card-picks"
            activeProps={{ className: 'text-emerald-400' }}
            className="text-sm text-slate-400 hover:text-slate-100"
          >
            Card picks
          </Link>
          <Link
            to="/upload"
            activeProps={{ className: 'text-emerald-400' }}
            className="text-sm text-slate-400 hover:text-slate-100"
          >
            Upload
          </Link>
          <div className="ml-auto">
            <AuthBar />
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">
        {isLoading ? null : authed ? <Outlet /> : <SignInCta />}
      </main>
    </div>
  );
}

function SignInCta() {
  return (
    <div className="mx-auto max-w-md rounded-lg border border-slate-800 bg-slate-900 p-8 text-center">
      <h1 className="text-2xl font-semibold">Sign in to continue</h1>
      <p className="mt-2 text-sm text-slate-400">
        このダッシュボードは Steam アカウントで保護されています。 許可された SteamID
        のみアクセス可能です。
      </p>
      <button
        type="button"
        onClick={loginWithSteam}
        className="mt-6 rounded bg-blue-600 px-4 py-2 font-medium hover:bg-blue-500"
      >
        Sign in with Steam
      </button>
    </div>
  );
}
