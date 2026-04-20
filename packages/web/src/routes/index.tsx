import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import ReactECharts from 'echarts-for-react';
import { api } from '../lib/api';
import { characterLabel, encounterLabel, pct } from '../lib/format';

export const Route = createFileRoute('/')({
  component: Dashboard,
});

function Dashboard() {
  const summaryQ = useQuery({
    queryKey: ['summary'],
    queryFn: async () => (await api.api.stats.summary.$get()).json(),
  });
  const charactersQ = useQuery({
    queryKey: ['characters'],
    queryFn: async () => (await api.api.stats.characters.$get()).json(),
  });
  const deathsQ = useQuery({
    queryKey: ['deaths'],
    queryFn: async () => (await api.api.stats.deaths.$get()).json(),
  });
  const ascensionQ = useQuery({
    queryKey: ['ascension'],
    queryFn: async () => (await api.api.stats.ascension.$get()).json(),
  });

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">Overview</h1>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card label="Total runs" value={summaryQ.data?.total ?? '—'} />
        <Card
          label="Wins"
          value={
            summaryQ.data
              ? `${summaryQ.data.wins} (${pct(summaryQ.data.wins / summaryQ.data.total)})`
              : '—'
          }
        />
        <Card label="Losses" value={summaryQ.data?.losses ?? '—'} />
        <Card label="Abandoned" value={summaryQ.data?.abandoned ?? '—'} />
      </section>

      <section className="rounded-lg border border-slate-800 bg-slate-900 p-6">
        <h2 className="mb-4 text-lg font-semibold">Character win rate</h2>
        {charactersQ.data && (
          <ReactECharts
            style={{ height: 320 }}
            option={{
              backgroundColor: 'transparent',
              tooltip: { trigger: 'axis' },
              grid: { left: 90, right: 80, top: 20, bottom: 40 },
              xAxis: {
                type: 'value',
                max: 1,
                axisLabel: {
                  formatter: (v: number) => `${(v * 100).toFixed(0)}%`,
                  color: '#94a3b8',
                },
                splitLine: { lineStyle: { color: '#1e293b' } },
              },
              yAxis: {
                type: 'category',
                data: [...charactersQ.data.characters]
                  .sort((a, b) => a.winRate - b.winRate)
                  .map((c) => characterLabel(c.character)),
                axisLabel: { color: '#e2e8f0' },
              },
              series: [
                {
                  type: 'bar',
                  data: [...charactersQ.data.characters]
                    .sort((a, b) => a.winRate - b.winRate)
                    .map((c) => ({
                      value: c.winRate,
                      itemStyle: { color: '#10b981' },
                      label: {
                        show: true,
                        position: 'right',
                        formatter: `${pct(c.winRate)} (${c.wins}/${c.runs})`,
                        color: '#cbd5e1',
                      },
                    })),
                },
              ],
            }}
          />
        )}
      </section>

      <section className="rounded-lg border border-slate-800 bg-slate-900 p-6">
        <h2 className="mb-4 text-lg font-semibold">Ascension win rate</h2>
        {ascensionQ.data && (
          <ReactECharts
            style={{ height: 260 }}
            option={{
              backgroundColor: 'transparent',
              tooltip: { trigger: 'axis' },
              grid: { left: 50, right: 30, top: 30, bottom: 40 },
              xAxis: {
                type: 'category',
                data: ascensionQ.data.ascension.map((a) => `A${a.ascension}`),
                axisLabel: { color: '#94a3b8' },
              },
              yAxis: {
                type: 'value',
                max: 1,
                axisLabel: {
                  formatter: (v: number) => `${(v * 100).toFixed(0)}%`,
                  color: '#94a3b8',
                },
                splitLine: { lineStyle: { color: '#1e293b' } },
              },
              series: [
                {
                  type: 'bar',
                  data: ascensionQ.data.ascension.map((a) => ({
                    value: a.winRate,
                    itemStyle: { color: '#60a5fa' },
                    label: {
                      show: true,
                      position: 'top',
                      formatter: `${a.wins}/${a.runs}`,
                      color: '#94a3b8',
                    },
                  })),
                },
              ],
            }}
          />
        )}
      </section>

      <section className="rounded-lg border border-slate-800 bg-slate-900 p-6">
        <h2 className="mb-4 text-lg font-semibold">Top death causes</h2>
        <table className="w-full text-sm">
          <thead className="text-slate-400">
            <tr>
              <th className="pb-2 text-left">Encounter</th>
              <th className="pb-2 text-right">Deaths</th>
            </tr>
          </thead>
          <tbody>
            {deathsQ.data?.deaths.slice(0, 10).map((d) => (
              <tr key={d.encounter} className="border-t border-slate-800">
                <td className="py-2">{encounterLabel(d.encounter)}</td>
                <td className="py-2 text-right font-mono">{d.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Card({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
    </div>
  );
}
