import { CHARACTERS } from '@sts2-lens/shared';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { api } from '../lib/api';
import { characterLabel, pct } from '../lib/format';
import { cardLabel } from '../lib/labels';

export const Route = createFileRoute('/card-picks')({
  component: CardPicksPage,
});

type Sort = 'pickRate' | 'winRateWhenPicked' | 'offered';

function CardPicksPage() {
  const [character, setCharacter] = useState<string>('');
  const [sort, setSort] = useState<Sort>('pickRate');
  const [minOffered, setMinOffered] = useState(10);

  const { data } = useQuery({
    queryKey: ['card-picks', character],
    queryFn: async () => {
      const query = character ? { character } : {};
      const res = await api.api.analysis['card-picks'].$get({ query });
      return res.json();
    },
  });

  const rows = useMemo(() => {
    const list = (data?.cards ?? []).filter((c) => c.offered >= minOffered);
    list.sort((a, b) => b[sort] - a[sort]);
    return list.slice(0, 60);
  }, [data, sort, minOffered]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline gap-4">
        <h1 className="text-3xl font-bold">Card picks</h1>
        <select
          value={character}
          onChange={(e) => setCharacter(e.target.value)}
          className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100"
        >
          <option value="">All characters</option>
          {CHARACTERS.map((c) => (
            <option key={c} value={c}>
              {characterLabel(c)}
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100"
        >
          <option value="pickRate">Sort by pick rate</option>
          <option value="winRateWhenPicked">Sort by win rate (when picked)</option>
          <option value="offered">Sort by times offered</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-400">
          Min offered
          <input
            type="number"
            value={minOffered}
            min={1}
            onChange={(e) => setMinOffered(Number(e.target.value) || 1)}
            className="w-16 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100"
          />
        </label>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-800">
        <table className="w-full text-sm">
          <thead className="bg-slate-900 text-left text-slate-400">
            <tr>
              <th className="px-4 py-2">Card</th>
              <th className="px-4 py-2 text-right">Offered</th>
              <th className="px-4 py-2 text-right">Picked</th>
              <th className="px-4 py-2 text-right">Pick rate</th>
              <th className="px-4 py-2 text-right">Win rate (picked)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.cardId} className="border-t border-slate-800">
                <td className="px-4 py-2">{cardLabel(c.cardId)}</td>
                <td className="px-4 py-2 text-right font-mono text-slate-400">{c.offered}</td>
                <td className="px-4 py-2 text-right font-mono text-slate-400">{c.picked}</td>
                <td className="px-4 py-2 text-right font-mono">{pct(c.pickRate)}</td>
                <td className="px-4 py-2 text-right font-mono">
                  {c.picked > 0 ? pct(c.winRateWhenPicked) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
