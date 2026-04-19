import { useQuery } from '@tanstack/react-query';
import { api } from './lib/api';

export function App() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['health'],
    queryFn: async () => {
      const res = await api.api.health.$get();
      return res.json();
    },
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-4xl px-6 py-16">
        <h1 className="text-4xl font-bold tracking-tight">sts2-lens</h1>
        <p className="mt-2 text-slate-400">Slay the Spire 2 run analyzer</p>

        <section className="mt-10 rounded-lg border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-lg font-semibold">API health</h2>
          {isLoading && <p className="mt-2 text-slate-400">checking…</p>}
          {error && <p className="mt-2 text-red-400">error: {String(error)}</p>}
          {data && (
            <pre className="mt-2 overflow-auto rounded bg-slate-950 p-3 text-sm text-emerald-300">
              {JSON.stringify(data, null, 2)}
            </pre>
          )}
        </section>
      </div>
    </div>
  );
}
