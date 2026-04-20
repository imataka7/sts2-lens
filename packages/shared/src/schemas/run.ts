import { z } from 'zod';

// NOTE: STS2 は Early Access でスキーマ変動中のため、全オブジェクトに .passthrough() を付与。
// schema_version 8 / 9 の両方を 131 サンプルで確認済み(2026-04)。

export const cardPropsSchema = z.record(z.unknown());

export const cardSchema = z
  .object({
    id: z.string(),
    floor_added_to_deck: z.number().int().optional(),
    current_upgrade_level: z.number().int().optional(),
    enchantment: z
      .object({
        id: z.string(),
        amount: z.number().optional(),
      })
      .passthrough()
      .optional(),
    props: cardPropsSchema.optional(),
  })
  .passthrough();

export const relicSchema = z
  .object({
    id: z.string(),
    floor_added_to_deck: z.number().int().optional(),
    props: z.record(z.unknown()).optional(),
  })
  .passthrough();

export const potionSchema = z
  .object({
    id: z.string(),
  })
  .passthrough();

export const badgeSchema = z
  .object({
    id: z.string(),
    rarity: z.string(),
  })
  .passthrough();

export const playerSchema = z
  .object({
    id: z.number().int(),
    character: z.string(),
    deck: z.array(cardSchema),
    relics: z.array(relicSchema),
    potions: z.array(potionSchema),
    max_potion_slot_count: z.number().int().optional(),
    badges: z.array(badgeSchema).optional(),
  })
  .passthrough();

export const roomSchema = z
  .object({
    room_type: z.string(),
    model_id: z.string().optional(),
    monster_ids: z.array(z.string()).optional(),
    turns_taken: z.number().int().optional(),
  })
  .passthrough();

export const cardChoiceSchema = z
  .object({
    card: cardSchema,
    was_picked: z.boolean(),
  })
  .passthrough();

export const cardTransformSchema = z
  .object({
    original_card: cardSchema,
    final_card: cardSchema,
  })
  .passthrough();

export const cardEnchantSchema = z
  .object({
    card: cardSchema,
    enchantment: z.string(),
  })
  .passthrough();

export const relicChoiceSchema = z
  .object({
    choice: z.string(),
    was_picked: z.boolean(),
  })
  .passthrough();

export const potionChoiceSchema = z
  .object({
    choice: z.string(),
    was_picked: z.boolean(),
  })
  .passthrough();

// event_choices は謎のタプル形式: [map_point_type_hint, [choice_object, ...]] の2要素配列で来る
// 柔軟に受ける
export const eventChoiceRawSchema = z.unknown();

export const ancientChoiceSchema = z
  .object({
    TextKey: z.string(),
    title: z.unknown().optional(),
    was_chosen: z.boolean(),
  })
  .passthrough();

export const playerStatsSchema = z
  .object({
    player_id: z.number().int(),
    current_hp: z.number().int().optional(),
    max_hp: z.number().int().optional(),
    max_hp_gained: z.number().int().optional(),
    max_hp_lost: z.number().int().optional(),
    damage_taken: z.number().int().optional(),
    hp_healed: z.number().int().optional(),
    current_gold: z.number().int().optional(),
    gold_gained: z.number().int().optional(),
    gold_lost: z.number().int().optional(),
    gold_spent: z.number().int().optional(),
    gold_stolen: z.number().int().optional(),
    card_choices: z.array(cardChoiceSchema).optional(),
    cards_gained: z.array(cardSchema).optional(),
    cards_removed: z.array(cardSchema).optional(),
    cards_transformed: z.array(cardTransformSchema).optional(),
    cards_enchanted: z.array(cardEnchantSchema).optional(),
    upgraded_cards: z.array(z.string()).optional(),
    downgraded_cards: z.array(z.string()).optional(),
    relic_choices: z.array(relicChoiceSchema).optional(),
    relics_removed: z.array(z.string()).optional(),
    potion_choices: z.array(potionChoiceSchema).optional(),
    potion_used: z.array(z.string()).optional(),
    potion_discarded: z.array(z.string()).optional(),
    bought_colorless: z.array(z.unknown()).optional(),
    bought_potions: z.array(z.unknown()).optional(),
    bought_relics: z.array(z.unknown()).optional(),
    rest_site_choices: z.array(z.unknown()).optional(),
    ancient_choice: z.array(ancientChoiceSchema).optional(),
    event_choices: eventChoiceRawSchema.optional(),
    completed_quests: z.array(z.string()).optional(),
  })
  .passthrough();

export const mapPointSchema = z
  .object({
    map_point_type: z.string(),
    rooms: z.array(roomSchema).optional(),
    player_stats: z.array(playerStatsSchema).optional(),
  })
  .passthrough();

export const runSchema = z
  .object({
    // meta
    schema_version: z.number().int().optional(),
    build_id: z.string(),
    platform_type: z.string().optional(),
    game_mode: z.string(),
    seed: z.string(),
    start_time: z.number().int(),
    run_time: z.number().int(),
    // result
    win: z.boolean(),
    was_abandoned: z.boolean(),
    killed_by_encounter: z.string(),
    killed_by_event: z.string(),
    // difficulty
    ascension: z.number().int(),
    modifiers: z.array(z.unknown()).optional(),
    // content
    acts: z.array(z.string()),
    players: z.array(playerSchema),
    map_point_history: z.array(z.array(mapPointSchema)),
  })
  .passthrough();

export type RunJson = z.infer<typeof runSchema>;
export type Card = z.infer<typeof cardSchema>;
export type Relic = z.infer<typeof relicSchema>;
export type MapPoint = z.infer<typeof mapPointSchema>;
export type Room = z.infer<typeof roomSchema>;
export type PlayerStats = z.infer<typeof playerStatsSchema>;
export type { PlayerStats as PlayerStatsType };
export type CardChoice = z.infer<typeof cardChoiceSchema>;
export type CardTransform = z.infer<typeof cardTransformSchema>;
export type CardEnchant = z.infer<typeof cardEnchantSchema>;
export type RelicChoice = z.infer<typeof relicChoiceSchema>;
export type PotionChoice = z.infer<typeof potionChoiceSchema>;
