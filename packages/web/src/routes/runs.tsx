import { CHARACTERS } from '@sts2-lens/shared';
import { useQuery } from '@tanstack/react-query';
import { Link, createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { api } from '../lib/api';
import { characterLabel, durationMins, encounterLabel, relTime } from '../lib/format';

export const Route = createFileRoute('/runs')({
  component: RunsList,
});

function RunsList() {
  const [character, setCharacter] = useState<string>('');
  const [winFilter, setWinFilter] = useState<'' | 'true' | 'false'>('');

  const runsQ = useQuery({
    queryKey: ['runs', { character, winFilter }],
    queryFn: async () => {
      const query: Record<string, string> = { limit: '200' };
      if (character) query.character = character;
      if (winFilter) query.win = winFilter;
      const res = await api.api.runs.$get({ query });
      return res.json();
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Runs</h1>
        {runsQ.data && (
          <div className="text-sm text-slate-400">
            Showing {runsQ.data.runs.length} / {runsQ.data.total}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Select
          label="Character"
          value={character}
          onChange={setCharacter}
          options={[
            { value: '', label: 'All' },
            ...CHARACTERS.map((c) => ({ value: c, label: characterLabel(c) })),
          ]}
        />
        <Select
          label="Result"
          value={winFilter}
          onChange={(v) => setWinFilter(v as '' | 'true' | 'false')}
          options={[
            { value: '', label: 'All' },
            { value: 'true', label: 'Wins' },
            { value: 'false', label: 'Losses' },
          ]}
        />
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-800">
        <table className="w-full text-sm">
          <thead className="bg-slate-900 text-left text-slate-400">
            <tr>
              <th className="px-4 py-2">Date</th>
              <th className="px-4 py-2">Character</th>
              <th className="px-4 py-2 text-right">Asc</th>
              <th className="px-4 py-2">Result</th>
              <th className="px-4 py-2 text-right">Floor</th>
              <th className="px-4 py-2 text-right">Time</th>
              <th className="px-4 py-2">Died to</th>
              <th className="px-4 py-2">Build</th>
            </tr>
          </thead>
          <tbody>
            {runsQ.data?.runs.map((r) => (
              <tr key={r.id} className="border-t border-slate-800 hover:bg-slate-900/50">
                <td className="px-4 py-2 text-slate-400">
                  <Link to="/runs/$id" params={{ id: r.id }} className="hover:text-slate-100">
                    {relTime(r.startTime)}
                  </Link>
                </td>
                <td className="px-4 py-2">{characterLabel(r.character)}</td>
                <td className="px-4 py-2 text-right font-mono">A{r.ascension}</td>
                <td className="px-4 py-2">
                  {r.wasAbandoned ? (
                    <span className="text-slate-500">abandon</span>
                  ) : r.win ? (
                    <span className="text-emerald-400">win</span>
                  ) : (
                    <span className="text-red-400">loss</span>
                  )}
                </td>
                <td className="px-4 py-2 text-right font-mono">{r.floorsReached}</td>
                <td className="px-4 py-2 text-right font-mono text-slate-400">
                  {durationMins(r.runTime)}
                </td>
                <td className="px-4 py-2 text-slate-400">
                  {r.killedByEncounter === 'NONE.NONE' ? '—' : encounterLabel(r.killedByEncounter)}
                </td>
                <td className="px-4 py-2 font-mono text-slate-500">{r.buildId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-slate-400">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
