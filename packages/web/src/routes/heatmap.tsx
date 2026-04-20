import { CHARACTERS } from '@sts2-lens/shared';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import ReactECharts from 'echarts-for-react';
import { useState } from 'react';
import { api } from '../lib/api';
import { characterLabel } from '../lib/format';

export const Route = createFileRoute('/heatmap')({
  component: HeatmapPage,
});

function HeatmapPage() {
  const [character, setCharacter] = useState<string>('');
  const { data } = useQuery({
    queryKey: ['heatmap', character],
    queryFn: async () => {
      const query = character ? { character } : {};
      const res = await api.api.analysis.heatmap.$get({ query });
      return res.json();
    },
  });

  const cells = data?.cells ?? [];
  const characters = Array.from(new Set(cells.map((c) => c.character))).sort();
  const maxFloor = cells.reduce((m, c) => Math.max(m, c.floor), 0);
  const floors = Array.from({ length: maxFloor }, (_, i) => i + 1);

  const heatmapData = cells.map((c) => [
    c.floor - 1,
    characters.indexOf(c.character),
    Number(c.avgDamage.toFixed(1)),
    c.samples,
  ]);

  const maxDamage = cells.reduce((m, c) => Math.max(m, c.avgDamage), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-bold">Damage heatmap</h1>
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
      </div>

      <section className="rounded-lg border border-slate-800 bg-slate-900 p-6">
        <p className="mb-3 text-sm text-slate-400">
          Average damage taken at each floor. Darker = harder.
        </p>
        <ReactECharts
          style={{ height: 360 }}
          option={{
            backgroundColor: 'transparent',
            tooltip: {
              position: 'top',
              formatter: (p: { data: [number, number, number, number] }) => {
                const [f, chIdx, d, n] = p.data;
                return `${characterLabel(characters[chIdx] ?? '')}<br/>Floor ${f + 1}<br/>avg damage ${d} (n=${n})`;
              },
            },
            grid: { left: 110, right: 30, top: 20, bottom: 40 },
            xAxis: {
              type: 'category',
              data: floors,
              splitArea: { show: true },
              axisLabel: { color: '#94a3b8' },
              name: 'Floor',
              nameTextStyle: { color: '#94a3b8' },
            },
            yAxis: {
              type: 'category',
              data: characters.map((c) => characterLabel(c)),
              splitArea: { show: true },
              axisLabel: { color: '#e2e8f0' },
            },
            visualMap: {
              min: 0,
              max: Math.max(1, maxDamage),
              calculable: false,
              orient: 'horizontal',
              left: 'center',
              bottom: 0,
              textStyle: { color: '#cbd5e1' },
              inRange: { color: ['#0f172a', '#1e40af', '#b91c1c', '#fca5a5'] },
            },
            series: [
              {
                type: 'heatmap',
                data: heatmapData,
                label: { show: false },
                emphasis: { itemStyle: { shadowBlur: 10 } },
              },
            ],
          }}
        />
      </section>
    </div>
  );
}
