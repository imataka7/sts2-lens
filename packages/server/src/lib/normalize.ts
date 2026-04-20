/**
 * .run JSON → D1 行オブジェクト群に変換するロジック。
 * packages/ingest のロジックと同じ内容だが、Drizzle 経由で直接 INSERT できるよう
 * テーブル別に型付き行を返す。
 */
import type { PlayerStats, RunJson } from '@sts2-lens/shared';
import type { schema } from '../db/client';

type Run = typeof schema.runs.$inferInsert;
type MapPoint = typeof schema.mapPoints.$inferInsert;
type Room = typeof schema.rooms.$inferInsert;
type CardChoice = typeof schema.cardChoices.$inferInsert;
type CardEvent = typeof schema.cardEvents.$inferInsert;
type RelicEvent = typeof schema.relicEvents.$inferInsert;
type EventChoice = typeof schema.eventChoices.$inferInsert;
type FinalDeck = typeof schema.finalDeck.$inferInsert;
type FinalRelic = typeof schema.finalRelics.$inferInsert;

export function normalizeRunForDb(
  run: RunJson,
  steamId: string,
  r2Key: string | null,
): {
  run: Run;
  mapPoints: MapPoint[];
  rooms: Room[];
  cardChoices: CardChoice[];
  cardEvents: CardEvent[];
  relicEvents: RelicEvent[];
  eventChoices: EventChoice[];
  finalDeck: FinalDeck[];
  finalRelics: FinalRelic[];
} {
  const runId = `${steamId}_${run.start_time}`;
  const player = run.players[0];
  if (!player) throw new Error(`run ${runId} has no players`);

  const mapPoints: MapPoint[] = [];
  const rooms: Room[] = [];
  const cardChoices: CardChoice[] = [];
  const cardEvents: CardEvent[] = [];
  const relicEvents: RelicEvent[] = [];
  const eventChoices: EventChoice[] = [];

  let ordinal = 0;
  let finalHp: number | null = null;
  let finalMaxHp: number | null = null;
  let finalGold: number | null = null;

  for (let actIndex = 0; actIndex < run.map_point_history.length; actIndex++) {
    const act = run.map_point_history[actIndex] ?? [];
    for (let floorInAct = 0; floorInAct < act.length; floorInAct++) {
      const pt = act[floorInAct];
      if (!pt) continue;
      ordinal++;
      const mapPointId = `${runId}_${ordinal}`;
      const ps: Partial<PlayerStats> = pt.player_stats?.[0] ?? {};

      mapPoints.push({
        id: mapPointId,
        runId,
        ordinal,
        actIndex,
        floorInAct,
        mapPointType: pt.map_point_type,
        currentHp: ps.current_hp ?? null,
        maxHp: ps.max_hp ?? null,
        currentGold: ps.current_gold ?? null,
        damageTaken: ps.damage_taken ?? null,
        hpHealed: ps.hp_healed ?? null,
        goldGained: ps.gold_gained ?? null,
        goldSpent: ps.gold_spent ?? null,
        goldStolen: ps.gold_stolen ?? null,
      });

      if (ps.current_hp != null) finalHp = ps.current_hp;
      if (ps.max_hp != null) finalMaxHp = ps.max_hp;
      if (ps.current_gold != null) finalGold = ps.current_gold;

      let roomOrd = 0;
      for (const r of pt.rooms ?? []) {
        roomOrd++;
        rooms.push({
          id: `${mapPointId}_r${roomOrd}`,
          runId,
          mapPointId,
          ordinal: roomOrd,
          roomType: r.room_type,
          modelId: r.model_id ?? null,
          monsterIds: r.monster_ids ?? null,
          turnsTaken: r.turns_taken ?? null,
        });
      }

      let ccIdx = 0;
      for (const cc of ps.card_choices ?? []) {
        ccIdx++;
        cardChoices.push({
          id: `${mapPointId}_cc${ccIdx}`,
          runId,
          mapPointId,
          floor: ordinal,
          cardId: cc.card.id,
          wasPicked: cc.was_picked,
          upgradeLevel: cc.card.current_upgrade_level ?? null,
        });
      }

      let ceIdx = 0;
      const pushCard = (
        type: string,
        cardId: string,
        upgradeLevel?: number | null,
        enchantmentId?: string | null,
        relatedCardId?: string | null,
      ) => {
        ceIdx++;
        cardEvents.push({
          id: `${mapPointId}_ce${ceIdx}`,
          runId,
          mapPointId,
          floor: ordinal,
          eventType: type,
          cardId,
          upgradeLevel: upgradeLevel ?? null,
          enchantmentId: enchantmentId ?? null,
          relatedCardId: relatedCardId ?? null,
        });
      };
      for (const c of ps.cards_gained ?? [])
        pushCard('gained', c.id, c.current_upgrade_level ?? null, c.enchantment?.id ?? null);
      for (const c of ps.cards_removed ?? [])
        pushCard('removed', c.id, c.current_upgrade_level ?? null, c.enchantment?.id ?? null);
      for (const id of ps.upgraded_cards ?? []) pushCard('upgraded', id);
      for (const id of ps.downgraded_cards ?? []) pushCard('downgraded', id);
      for (const t of ps.cards_transformed ?? []) {
        pushCard('transformed_from', t.original_card.id, null, null, t.final_card.id);
        pushCard('transformed_to', t.final_card.id, null, null, t.original_card.id);
      }
      for (const e of ps.cards_enchanted ?? [])
        pushCard('enchanted', e.card.id, e.card.current_upgrade_level ?? null, e.enchantment);

      let reIdx = 0;
      const pushRelic = (relicId: string, wasPicked: boolean, source: string) => {
        reIdx++;
        relicEvents.push({
          id: `${mapPointId}_re${reIdx}`,
          runId,
          mapPointId,
          floor: ordinal,
          relicId,
          wasPicked,
          source,
        });
      };
      const ptSource = pt.map_point_type;
      for (const rc of ps.relic_choices ?? []) pushRelic(rc.choice, rc.was_picked, ptSource);
      for (const r of ps.bought_relics ?? []) {
        if (r && typeof r === 'object') {
          const id =
            (r as { id?: string; choice?: string }).id ?? (r as { choice?: string }).choice ?? null;
          if (id) pushRelic(id, true, 'shop');
        } else if (typeof r === 'string') {
          pushRelic(r, true, 'shop');
        }
      }

      let ecIdx = 0;
      const pushChoice = (
        type: string,
        key: string,
        wasChosen: boolean | null,
        payload: unknown,
      ) => {
        ecIdx++;
        eventChoices.push({
          id: `${mapPointId}_ec${ecIdx}`,
          runId,
          mapPointId,
          floor: ordinal,
          choiceType: type,
          choiceKey: key,
          wasChosen,
          payload,
        });
      };
      if (ps.event_choices) pushChoice('event', 'event_choices', null, ps.event_choices);
      for (const rsc of ps.rest_site_choices ?? []) {
        const key = typeof rsc === 'string' ? rsc : JSON.stringify(rsc);
        pushChoice('rest', key, true, rsc);
      }
      for (const ac of ps.ancient_choice ?? []) {
        pushChoice('ancient', ac.TextKey, ac.was_chosen, ac);
      }
    }
  }

  // final deck
  const deckMap = new Map<string, FinalDeck>();
  for (const c of player.deck) {
    const upgradeLevel = c.current_upgrade_level ?? 0;
    const enchantmentId = c.enchantment?.id ?? null;
    const key = `${c.id}|${upgradeLevel}|${enchantmentId ?? ''}`;
    const existing = deckMap.get(key);
    if (existing) {
      existing.count = (existing.count as number) + 1;
    } else {
      deckMap.set(key, {
        id: `${runId}_fd${deckMap.size}`,
        runId,
        cardId: c.id,
        upgradeLevel,
        enchantmentId,
        count: 1,
      });
    }
  }
  const finalDeck = Array.from(deckMap.values());

  const finalRelics: FinalRelic[] = player.relics.map((r) => ({
    runId,
    relicId: r.id,
    floorAddedToDeck: r.floor_added_to_deck ?? null,
  }));

  const runRow: Run = {
    id: runId,
    steamId,
    seed: run.seed,
    startTime: run.start_time,
    runTime: run.run_time,
    buildId: run.build_id,
    gameMode: run.game_mode,
    schemaVersion: run.schema_version ?? null,
    platformType: run.platform_type ?? null,
    character: player.character,
    ascension: run.ascension,
    win: run.win,
    wasAbandoned: run.was_abandoned,
    killedByEncounter: run.killed_by_encounter,
    killedByEvent: run.killed_by_event,
    actsReached: run.acts.length,
    floorsReached: ordinal,
    finalHp,
    finalMaxHp,
    finalGold,
    acts: run.acts,
    modifiers: run.modifiers ?? [],
    r2Key,
  };

  return {
    run: runRow,
    mapPoints,
    rooms,
    cardChoices,
    cardEvents,
    relicEvents,
    eventChoices,
    finalDeck,
    finalRelics,
  };
}
