import { CHARACTER_LABELS } from '@sts2-lens/shared';

export function characterLabel(id: string): string {
  return (CHARACTER_LABELS as Record<string, string>)[id] ?? id.replace('CHARACTER.', '');
}

export function pct(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}

export function durationMins(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function relTime(epochSec: number): string {
  const d = new Date(epochSec * 1000);
  return d.toLocaleString('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function encounterLabel(id: string): string {
  return id
    .replace(/^ENCOUNTER\./, '')
    .replace(/_/g, ' ')
    .toLowerCase();
}
