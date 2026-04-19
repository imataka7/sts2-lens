import { sql } from 'drizzle-orm';
import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Steam プロファイル(1 SteamID につき 1 行) */
export const users = sqliteTable('users', {
  steamId: text('steam_id').primaryKey(),
  personaName: text('persona_name'),
  avatarUrl: text('avatar_url'),
  createdAt: integer('created_at').notNull(),
  lastLoginAt: integer('last_login_at'),
});

/** 1ラン = 1行。`id` は `{steamId}_{start_time}` */
export const runs = sqliteTable('runs', {
  id: text('id').primaryKey(),
  steamId: text('steam_id').notNull(),

  // meta
  seed: text('seed').notNull(),
  startTime: integer('start_time').notNull(),
  runTime: integer('run_time').notNull(),
  buildId: text('build_id').notNull(),
  gameMode: text('game_mode').notNull(),
  schemaVersion: integer('schema_version'),
  platformType: text('platform_type'),

  // difficulty
  character: text('character').notNull(),
  ascension: integer('ascension').notNull(),

  // result
  win: integer('win', { mode: 'boolean' }).notNull(),
  wasAbandoned: integer('was_abandoned', { mode: 'boolean' }).notNull(),
  killedByEncounter: text('killed_by_encounter').notNull(),
  killedByEvent: text('killed_by_event').notNull(),

  // derived
  actsReached: integer('acts_reached').notNull(),
  floorsReached: integer('floors_reached').notNull(),
  finalHp: integer('final_hp'),
  finalMaxHp: integer('final_max_hp'),
  finalGold: integer('final_gold'),

  // JSON blobs (array of strings)
  acts: text('acts', { mode: 'json' }).$type<string[]>().notNull(),
  modifiers: text('modifiers', { mode: 'json' }).$type<unknown[]>(),

  // R2 pointer
  r2Key: text('r2_key'),

  importedAt: integer('imported_at').notNull().default(sql`(unixepoch())`),
});

/** マップの通過点(1ラン=N行)。ordinal は通過順、floor は同じ act 内の通し番号。 */
export const mapPoints = sqliteTable('map_points', {
  id: text('id').primaryKey(), // `{runId}_{ordinal}`
  runId: text('run_id').notNull(),
  ordinal: integer('ordinal').notNull(),
  actIndex: integer('act_index').notNull(),
  floorInAct: integer('floor_in_act').notNull(),
  mapPointType: text('map_point_type').notNull(),

  // snapshot after the point
  currentHp: integer('current_hp'),
  maxHp: integer('max_hp'),
  currentGold: integer('current_gold'),
  damageTaken: integer('damage_taken'),
  hpHealed: integer('hp_healed'),
  goldGained: integer('gold_gained'),
  goldSpent: integer('gold_spent'),
  goldStolen: integer('gold_stolen'),
});

/** map_point 内の個別戦闘/イベント(通常 1:1 だが複数入ることもある) */
export const rooms = sqliteTable('rooms', {
  id: text('id').primaryKey(),
  runId: text('run_id').notNull(),
  mapPointId: text('map_point_id').notNull(),
  ordinal: integer('ordinal').notNull(),
  roomType: text('room_type').notNull(),
  modelId: text('model_id'),
  monsterIds: text('monster_ids', { mode: 'json' }).$type<string[]>(),
  turnsTaken: integer('turns_taken'),
});

/** カード選択肢(選ばなかったものも含む、was_picked=false もあり) */
export const cardChoices = sqliteTable('card_choices', {
  id: text('id').primaryKey(),
  runId: text('run_id').notNull(),
  mapPointId: text('map_point_id').notNull(),
  floor: integer('floor').notNull(),
  cardId: text('card_id').notNull(),
  wasPicked: integer('was_picked', { mode: 'boolean' }).notNull(),
  upgradeLevel: integer('upgrade_level'),
});

/** デッキ変化イベント: gained/removed/upgraded/downgraded/transformed_from/transformed_to/enchanted */
export const cardEvents = sqliteTable('card_events', {
  id: text('id').primaryKey(),
  runId: text('run_id').notNull(),
  mapPointId: text('map_point_id').notNull(),
  floor: integer('floor').notNull(),
  eventType: text('event_type').notNull(), // gained|removed|upgraded|downgraded|transformed_from|transformed_to|enchanted
  cardId: text('card_id').notNull(),
  upgradeLevel: integer('upgrade_level'),
  enchantmentId: text('enchantment_id'),
  relatedCardId: text('related_card_id'), // transform ペアの相方
});

/** レリック取得ログ */
export const relicEvents = sqliteTable('relic_events', {
  id: text('id').primaryKey(),
  runId: text('run_id').notNull(),
  mapPointId: text('map_point_id').notNull(),
  floor: integer('floor').notNull(),
  relicId: text('relic_id').notNull(),
  wasPicked: integer('was_picked', { mode: 'boolean' }).notNull(),
  source: text('source'), // boss|elite|shop|event|starting|rest_site
});

/** イベント/休憩/古代 での選択(テキストキーで保持、詳細はJSON) */
export const eventChoices = sqliteTable('event_choices', {
  id: text('id').primaryKey(),
  runId: text('run_id').notNull(),
  mapPointId: text('map_point_id').notNull(),
  floor: integer('floor').notNull(),
  choiceType: text('choice_type').notNull(), // event|rest|ancient
  choiceKey: text('choice_key').notNull(),
  wasChosen: integer('was_chosen', { mode: 'boolean' }),
  payload: text('payload', { mode: 'json' }).$type<unknown>(),
});

/** 最終デッキ(集計用に非正規化)。synthetic id を使うのは enchantment が PK に乗らないため */
export const finalDeck = sqliteTable('final_deck', {
  id: text('id').primaryKey(),
  runId: text('run_id').notNull(),
  cardId: text('card_id').notNull(),
  upgradeLevel: integer('upgrade_level').notNull().default(0),
  enchantmentId: text('enchantment_id'),
  count: integer('count').notNull(),
});

/** 最終レリック */
export const finalRelics = sqliteTable(
  'final_relics',
  {
    runId: text('run_id').notNull(),
    relicId: text('relic_id').notNull(),
    floorAddedToDeck: integer('floor_added_to_deck'),
  },
  (t) => ({ pk: primaryKey({ columns: [t.runId, t.relicId] }) }),
);
