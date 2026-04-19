import { readFileSync } from 'node:fs';
import { type RunJson, runSchema } from '@sts2-lens/shared';

/** 1つの .run を読み込んで Zod で検証 */
export function parseRunFile(path: string): { run: RunJson; raw: string } {
  const raw = readFileSync(path, 'utf-8');
  const run = runSchema.parse(JSON.parse(raw));
  return { run, raw };
}

export type NormalizedRun = {
  run: Record<string, unknown>;
  mapPoints: Record<string, unknown>[];
  rooms: Record<string, unknown>[];
  cardChoices: Record<string, unknown>[];
  cardEvents: Record<string, unknown>[];
  relicEvents: Record<string, unknown>[];
  eventChoices: Record<string, unknown>[];
  finalDeck: Record<string, unknown>[];
  finalRelics: Record<string, unknown>[];
};

/** .run JSON を D1 テーブル行の集合に展開 */
export function normalizeRun(
  run: RunJson,
  steamId: string,
  r2Key: string | null = null,
): NormalizedRun {
  const runId = `${steamId}_${run.start_time}`;
  const player = run.players[0];
  if (!player) throw new Error(`run ${runId} has no players`);

  const mapPoints: Record<string, unknown>[] = [];
  const rooms: Record<string, unknown>[] = [];
  const cardChoices: Record<string, unknown>[] = [];
  const cardEvents: Record<string, unknown>[] = [];
  const relicEvents: Record<string, unknown>[] = [];
  const eventChoicesOut: Record<string, unknown>[] = [];

  let ordinal = 0;
  let finalStats = {
    currentHp: null as number | null,
    maxHp: null as number | null,
    currentGold: null as number | null,
  };

  for (let actIndex = 0; actIndex < run.map_point_history.length; actIndex++) {
    const act = run.map_point_history[actIndex] ?? [];
    for (let floorInAct = 0; floorInAct < act.length; floorInAct++) {
      const pt = act[floorInAct];
      if (!pt) continue;
      ordinal++;
      const mapPointId = `${runId}_${ordinal}`;
      const ps = pt.player_stats?.[0] ?? {};

      mapPoints.push({
        id: mapPointId,
        run_id: runId,
        ordinal,
        act_index: actIndex,
        floor_in_act: floorInAct,
        map_point_type: pt.map_point_type,
        current_hp: ps.current_hp ?? null,
        max_hp: ps.max_hp ?? null,
        current_gold: ps.current_gold ?? null,
        damage_taken: ps.damage_taken ?? null,
        hp_healed: ps.hp_healed ?? null,
        gold_gained: ps.gold_gained ?? null,
        gold_spent: ps.gold_spent ?? null,
        gold_stolen: ps.gold_stolen ?? null,
      });

      if (ps.current_hp != null) finalStats.currentHp = ps.current_hp;
      if (ps.max_hp != null) finalStats.maxHp = ps.max_hp;
      if (ps.current_gold != null) finalStats.currentGold = ps.current_gold;

      // rooms
      let roomOrd = 0;
      for (const r of pt.rooms ?? []) {
        roomOrd++;
        rooms.push({
          id: `${mapPointId}_r${roomOrd}`,
          run_id: runId,
          map_point_id: mapPointId,
          ordinal: roomOrd,
          room_type: r.room_type,
          model_id: r.model_id ?? null,
          monster_ids: r.monster_ids ?? null,
          turns_taken: r.turns_taken ?? null,
        });
      }

      // card_choices
      let ccIdx = 0;
      for (const cc of ps.card_choices ?? []) {
        ccIdx++;
        cardChoices.push({
          id: `${mapPointId}_cc${ccIdx}`,
          run_id: runId,
          map_point_id: mapPointId,
          floor: ordinal,
          card_id: cc.card.id,
          was_picked: cc.was_picked,
          upgrade_level: cc.card.current_upgrade_level ?? null,
        });
      }

      // card_events
      let ceIdx = 0;
      const pushCardEvent = (
        type: string,
        cardId: string,
        upgradeLevel?: number | null,
        enchantmentId?: string | null,
        relatedCardId?: string | null,
      ) => {
        ceIdx++;
        cardEvents.push({
          id: `${mapPointId}_ce${ceIdx}`,
          run_id: runId,
          map_point_id: mapPointId,
          floor: ordinal,
          event_type: type,
          card_id: cardId,
          upgrade_level: upgradeLevel ?? null,
          enchantment_id: enchantmentId ?? null,
          related_card_id: relatedCardId ?? null,
        });
      };
      for (const c of ps.cards_gained ?? []) {
        pushCardEvent(
          'gained',
          c.id,
          c.current_upgrade_level,
          c.enchantment?.id ?? null,
        );
      }
      for (const c of ps.cards_removed ?? []) {
        pushCardEvent('removed', c.id, c.current_upgrade_level, c.enchantment?.id ?? null);
      }
      for (const id of ps.upgraded_cards ?? []) {
        pushCardEvent('upgraded', id);
      }
      for (const id of ps.downgraded_cards ?? []) {
        pushCardEvent('downgraded', id);
      }
      for (const t of ps.cards_transformed ?? []) {
        pushCardEvent(
          'transformed_from',
          t.original_card.id,
          t.original_card.current_upgrade_level,
          null,
          t.final_card.id,
        );
        pushCardEvent(
          'transformed_to',
          t.final_card.id,
          t.final_card.current_upgrade_level,
          null,
          t.original_card.id,
        );
      }
      for (const e of ps.cards_enchanted ?? []) {
        pushCardEvent(
          'enchanted',
          e.card.id,
          e.card.current_upgrade_level,
          e.enchantment,
        );
      }

      // relic_events (choices + bought)
      let reIdx = 0;
      const pushRelicEvent = (relicId: string, wasPicked: boolean, source: string) => {
        reIdx++;
        relicEvents.push({
          id: `${mapPointId}_re${reIdx}`,
          run_id: runId,
          map_point_id: mapPointId,
          floor: ordinal,
          relic_id: relicId,
          was_picked: wasPicked,
          source,
        });
      };
      const sourceFromPt = pt.map_point_type;
      for (const rc of ps.relic_choices ?? []) {
        pushRelicEvent(rc.choice, rc.was_picked, sourceFromPt);
      }
      for (const r of ps.bought_relics ?? []) {
        // bought_relics の形は不安定。id を抽出
        if (r && typeof r === 'object') {
          const id = (r as { id?: string; choice?: string }).id ??
            (r as { choice?: string }).choice ??
            null;
          if (id) pushRelicEvent(id, true, 'shop');
        } else if (typeof r === 'string') {
          pushRelicEvent(r, true, 'shop');
        }
      }

      // event_choices / rest_site_choices / ancient_choice をまとめて eventChoices に
      let ecIdx = 0;
      const pushEventChoice = (type: string, key: string, wasChosen: boolean | null, payload: unknown) => {
        ecIdx++;
        eventChoicesOut.push({
          id: `${mapPointId}_ec${ecIdx}`,
          run_id: runId,
          map_point_id: mapPointId,
          floor: ordinal,
          choice_type: type,
          choice_key: key,
          was_chosen: wasChosen,
          payload,
        });
      };
      if (ps.event_choices) {
        pushEventChoice('event', 'event_choices', null, ps.event_choices);
      }
      for (const rsc of ps.rest_site_choices ?? []) {
        const key = typeof rsc === 'string' ? rsc : JSON.stringify(rsc);
        pushEventChoice('rest', key, true, rsc);
      }
      for (const ac of ps.ancient_choice ?? []) {
        pushEventChoice('ancient', ac.TextKey, ac.was_chosen, ac);
      }
    }
  }

  // final deck (count duplicates)
  const deckMap = new Map<string, { cardId: string; upgradeLevel: number; enchantmentId: string | null; count: number }>();
  for (const c of player.deck) {
    const upgradeLevel = c.current_upgrade_level ?? 0;
    const enchantmentId = c.enchantment?.id ?? null;
    const key = `${c.id}|${upgradeLevel}|${enchantmentId ?? ''}`;
    const existing = deckMap.get(key);
    if (existing) existing.count++;
    else deckMap.set(key, { cardId: c.id, upgradeLevel, enchantmentId, count: 1 });
  }
  const finalDeck: Record<string, unknown>[] = Array.from(deckMap.values()).map((d, idx) => ({
    id: `${runId}_fd${idx}`,
    run_id: runId,
    card_id: d.cardId,
    upgrade_level: d.upgradeLevel,
    enchantment_id: d.enchantmentId,
    count: d.count,
  }));

  const finalRelics: Record<string, unknown>[] = player.relics.map((r) => ({
    run_id: runId,
    relic_id: r.id,
    floor_added_to_deck: r.floor_added_to_deck ?? null,
  }));

  const runsRow: Record<string, unknown> = {
    id: runId,
    steam_id: steamId,
    seed: run.seed,
    start_time: run.start_time,
    run_time: run.run_time,
    build_id: run.build_id,
    game_mode: run.game_mode,
    schema_version: run.schema_version ?? null,
    platform_type: run.platform_type ?? null,
    character: player.character,
    ascension: run.ascension,
    win: run.win,
    was_abandoned: run.was_abandoned,
    killed_by_encounter: run.killed_by_encounter,
    killed_by_event: run.killed_by_event,
    acts_reached: run.acts.length,
    floors_reached: ordinal,
    final_hp: finalStats.currentHp,
    final_max_hp: finalStats.maxHp,
    final_gold: finalStats.currentGold,
    acts: run.acts,
    modifiers: run.modifiers ?? [],
    r2_key: r2Key,
  };

  return {
    run: runsRow,
    mapPoints,
    rooms,
    cardChoices,
    cardEvents,
    relicEvents,
    eventChoices: eventChoicesOut,
    finalDeck,
    finalRelics,
  };
}
