import type { NormalizedRun } from './parse';

/** SQLite リテラルとしてシリアライズ */
function toSqlValue(v: unknown): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'boolean') return v ? '1' : '0';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  if (typeof v === 'string') return `'${v.replace(/'/g, "''")}'`;
  // array / object → JSON string
  return toSqlValue(JSON.stringify(v));
}

function buildInsert(
  table: string,
  rows: Record<string, unknown>[],
  columns: string[],
): string | null {
  if (rows.length === 0) return null;
  const cols = columns.join(', ');
  const parts: string[] = [];
  for (const r of rows) {
    const vals = columns.map((c) => toSqlValue(r[c])).join(', ');
    parts.push(`(${vals})`);
  }
  return `INSERT INTO ${table} (${cols}) VALUES\n${parts.join(',\n')};`;
}

const RUN_COLUMNS = [
  'id',
  'steam_id',
  'seed',
  'start_time',
  'run_time',
  'build_id',
  'game_mode',
  'schema_version',
  'platform_type',
  'character',
  'ascension',
  'win',
  'was_abandoned',
  'killed_by_encounter',
  'killed_by_event',
  'acts_reached',
  'floors_reached',
  'final_hp',
  'final_max_hp',
  'final_gold',
  'acts',
  'modifiers',
  'r2_key',
];

const MAP_POINT_COLUMNS = [
  'id',
  'run_id',
  'ordinal',
  'act_index',
  'floor_in_act',
  'map_point_type',
  'current_hp',
  'max_hp',
  'current_gold',
  'damage_taken',
  'hp_healed',
  'gold_gained',
  'gold_spent',
  'gold_stolen',
];

const ROOM_COLUMNS = [
  'id',
  'run_id',
  'map_point_id',
  'ordinal',
  'room_type',
  'model_id',
  'monster_ids',
  'turns_taken',
];

const CARD_CHOICE_COLUMNS = [
  'id',
  'run_id',
  'map_point_id',
  'floor',
  'card_id',
  'was_picked',
  'upgrade_level',
];

const CARD_EVENT_COLUMNS = [
  'id',
  'run_id',
  'map_point_id',
  'floor',
  'event_type',
  'card_id',
  'upgrade_level',
  'enchantment_id',
  'related_card_id',
];

const RELIC_EVENT_COLUMNS = [
  'id',
  'run_id',
  'map_point_id',
  'floor',
  'relic_id',
  'was_picked',
  'source',
];

const EVENT_CHOICE_COLUMNS = [
  'id',
  'run_id',
  'map_point_id',
  'floor',
  'choice_type',
  'choice_key',
  'was_chosen',
  'payload',
];

const FINAL_DECK_COLUMNS = [
  'id',
  'run_id',
  'card_id',
  'upgrade_level',
  'enchantment_id',
  'count',
];
const FINAL_RELICS_COLUMNS = ['run_id', 'relic_id', 'floor_added_to_deck'];

export function toSql(n: NormalizedRun): string {
  const parts: string[] = [];
  const push = (sql: string | null) => sql && parts.push(sql);

  // 冪等化: run_id で既存を消してから入れる
  const runId = n.run.id as string;
  const del = `'${runId.replace(/'/g, "''")}'`;
  parts.push(`DELETE FROM final_relics WHERE run_id = ${del};`);
  parts.push(`DELETE FROM final_deck WHERE run_id = ${del};`);
  parts.push(`DELETE FROM event_choices WHERE run_id = ${del};`);
  parts.push(`DELETE FROM relic_events WHERE run_id = ${del};`);
  parts.push(`DELETE FROM card_events WHERE run_id = ${del};`);
  parts.push(`DELETE FROM card_choices WHERE run_id = ${del};`);
  parts.push(`DELETE FROM rooms WHERE run_id = ${del};`);
  parts.push(`DELETE FROM map_points WHERE run_id = ${del};`);
  parts.push(`DELETE FROM runs WHERE id = ${del};`);

  push(buildInsert('runs', [n.run], RUN_COLUMNS));
  push(buildInsert('map_points', n.mapPoints, MAP_POINT_COLUMNS));
  push(buildInsert('rooms', n.rooms, ROOM_COLUMNS));
  push(buildInsert('card_choices', n.cardChoices, CARD_CHOICE_COLUMNS));
  push(buildInsert('card_events', n.cardEvents, CARD_EVENT_COLUMNS));
  push(buildInsert('relic_events', n.relicEvents, RELIC_EVENT_COLUMNS));
  push(buildInsert('event_choices', n.eventChoices, EVENT_CHOICE_COLUMNS));
  push(buildInsert('final_deck', n.finalDeck, FINAL_DECK_COLUMNS));
  push(buildInsert('final_relics', n.finalRelics, FINAL_RELICS_COLUMNS));

  return parts.join('\n');
}
