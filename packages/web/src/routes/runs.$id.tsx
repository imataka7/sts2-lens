import { useQuery } from '@tanstack/react-query';
import { Link, createFileRoute } from '@tanstack/react-router';
import ReactECharts from 'echarts-for-react';
import { api } from '../lib/api';
import { characterLabel, durationMins, encounterLabel, relTime } from '../lib/format';
import { cardLabel, relicLabel } from '../lib/labels';

export const Route = createFileRoute('/runs/$id')({
  component: RunDetail,
});

function RunDetail() {
  const { id } = Route.useParams();
  const { data, isLoading } = useQuery({
    queryKey: ['run', id],
    queryFn: async () => (await api.api.runs[':id'].$get({ param: { id } })).json(),
  });

  if (isLoading) return <p className="text-slate-400">Loading…</p>;
  if (!data || 'error' in data) return <p className="text-red-400">Run not found</p>;
  const { run, mapPoints, finalDeck, finalRelics, cardChoices, relicEvents } = data;

  const floorLabels = mapPoints.map((p) => p.ordinal);
  const hpSeries = mapPoints.map((p) => p.currentHp ?? null);
  const maxHpSeries = mapPoints.map((p) => p.maxHp ?? null);
  const goldSeries = mapPoints.map((p) => p.currentGold ?? null);
  const damageSeries = mapPoints.map((p) => p.damageTaken ?? 0);
  const pointTypes = mapPoints.map((p) => p.mapPointType);

  return (
    <div className="space-y-8">
      <div>
        <Link to="/runs" className="text-sm text-slate-400 hover:text-slate-200">
          ← back to runs
        </Link>
        <h1 className="mt-2 text-3xl font-bold">
          {characterLabel(run.character)} — A{run.ascension} —{' '}
          {run.wasAbandoned ? (
            <span className="text-slate-500">abandoned</span>
          ) : run.win ? (
            <span className="text-emerald-400">win</span>
          ) : (
            <span className="text-red-400">loss</span>
          )}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {relTime(run.startTime)} · {durationMins(run.runTime)} · floor {run.floorsReached} · build{' '}
          {run.buildId}
          {run.killedByEncounter !== 'NONE.NONE' && (
            <> · died to {encounterLabel(run.killedByEncounter)}</>
          )}
        </p>
      </div>

      <section className="rounded-lg border border-slate-800 bg-slate-900 p-6">
        <h2 className="mb-3 text-lg font-semibold">HP / Max HP / Gold across floors</h2>
        <ReactECharts
          style={{ height: 320 }}
          option={{
            backgroundColor: 'transparent',
            tooltip: { trigger: 'axis' },
            legend: { textStyle: { color: '#cbd5e1' }, top: 0 },
            grid: { left: 50, right: 60, top: 40, bottom: 40 },
            xAxis: {
              type: 'category',
              data: floorLabels,
              axisLabel: { color: '#94a3b8' },
              name: 'Floor',
              nameTextStyle: { color: '#94a3b8' },
            },
            yAxis: [
              {
                type: 'value',
                name: 'HP',
                axisLabel: { color: '#94a3b8' },
                splitLine: { lineStyle: { color: '#1e293b' } },
              },
              {
                type: 'value',
                name: 'Gold',
                position: 'right',
                axisLabel: { color: '#94a3b8' },
                splitLine: { show: false },
              },
            ],
            series: [
              {
                name: 'HP',
                type: 'line',
                data: hpSeries,
                itemStyle: { color: '#10b981' },
                smooth: true,
              },
              {
                name: 'Max HP',
                type: 'line',
                data: maxHpSeries,
                itemStyle: { color: '#64748b' },
                lineStyle: { type: 'dashed' },
              },
              {
                name: 'Gold',
                type: 'line',
                yAxisIndex: 1,
                data: goldSeries,
                itemStyle: { color: '#f59e0b' },
              },
            ],
          }}
        />
      </section>

      <section className="rounded-lg border border-slate-800 bg-slate-900 p-6">
        <h2 className="mb-3 text-lg font-semibold">Damage taken per floor</h2>
        <ReactECharts
          style={{ height: 220 }}
          option={{
            backgroundColor: 'transparent',
            tooltip: { trigger: 'axis' },
            grid: { left: 50, right: 30, top: 20, bottom: 40 },
            xAxis: {
              type: 'category',
              data: floorLabels,
              axisLabel: { color: '#94a3b8' },
            },
            yAxis: {
              type: 'value',
              axisLabel: { color: '#94a3b8' },
              splitLine: { lineStyle: { color: '#1e293b' } },
            },
            series: [
              {
                type: 'bar',
                data: damageSeries.map((d, i) => ({
                  value: d,
                  itemStyle: {
                    color:
                      pointTypes[i] === 'boss'
                        ? '#ef4444'
                        : pointTypes[i] === 'elite'
                          ? '#f97316'
                          : '#3b82f6',
                  },
                })),
              },
            ],
          }}
        />
        <p className="mt-2 text-xs text-slate-500">
          <span className="text-red-400">■</span> boss · <span className="text-orange-400">■</span>{' '}
          elite · <span className="text-blue-400">■</span> other
        </p>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-3 text-lg font-semibold">
            Final deck ({finalDeck.reduce((s, c) => s + c.count, 0)} cards)
          </h2>
          <ul className="space-y-1 text-sm">
            {[...finalDeck]
              .sort((a, b) => b.count - a.count || a.cardId.localeCompare(b.cardId))
              .map((c) => (
                <li key={c.id} className="flex items-baseline justify-between">
                  <span>
                    {cardLabel(c.cardId)}
                    {c.upgradeLevel > 0 && (
                      <span className="text-emerald-400">+{c.upgradeLevel}</span>
                    )}
                    {c.enchantmentId && (
                      <span className="ml-1 text-violet-400 text-xs">
                        [{c.enchantmentId.replace('ENCHANTMENT.', '').toLowerCase()}]
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-slate-500">x{c.count}</span>
                </li>
              ))}
          </ul>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-3 text-lg font-semibold">Relics ({finalRelics.length})</h2>
          <ul className="space-y-1 text-sm">
            {finalRelics.map((r) => (
              <li key={r.relicId} className="flex items-baseline justify-between">
                <span>{relicLabel(r.relicId)}</span>
                <span className="font-mono text-slate-500">
                  {r.floorAddedToDeck != null ? `f${r.floorAddedToDeck}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="rounded-lg border border-slate-800 bg-slate-900 p-6">
        <h2 className="mb-3 text-lg font-semibold">Card choices ({cardChoices.length})</h2>
        <div className="grid grid-cols-1 gap-1 text-xs md:grid-cols-2">
          {cardChoices.map((cc) => (
            <div
              key={cc.id}
              className={`flex items-baseline justify-between rounded px-2 py-1 ${cc.wasPicked ? 'bg-emerald-950/40' : 'text-slate-500'}`}
            >
              <span>
                <span className="font-mono text-slate-500">f{cc.floor}</span> {cardLabel(cc.cardId)}
                {cc.wasPicked && <span className="ml-2 text-emerald-400">✓</span>}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
