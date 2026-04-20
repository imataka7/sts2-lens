export function cardLabel(id: string): string {
  return id
    .replace(/^CARD\./, '')
    .replace(/_/g, ' ')
    .toLowerCase();
}

export function relicLabel(id: string): string {
  return id
    .replace(/^RELIC\./, '')
    .replace(/_/g, ' ')
    .toLowerCase();
}
