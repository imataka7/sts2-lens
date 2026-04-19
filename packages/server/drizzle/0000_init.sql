CREATE TABLE `card_choices` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`map_point_id` text NOT NULL,
	`floor` integer NOT NULL,
	`card_id` text NOT NULL,
	`was_picked` integer NOT NULL,
	`upgrade_level` integer
);
--> statement-breakpoint
CREATE TABLE `card_events` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`map_point_id` text NOT NULL,
	`floor` integer NOT NULL,
	`event_type` text NOT NULL,
	`card_id` text NOT NULL,
	`upgrade_level` integer,
	`enchantment_id` text,
	`related_card_id` text
);
--> statement-breakpoint
CREATE TABLE `event_choices` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`map_point_id` text NOT NULL,
	`floor` integer NOT NULL,
	`choice_type` text NOT NULL,
	`choice_key` text NOT NULL,
	`was_chosen` integer,
	`payload` text
);
--> statement-breakpoint
CREATE TABLE `final_deck` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`card_id` text NOT NULL,
	`upgrade_level` integer DEFAULT 0 NOT NULL,
	`enchantment_id` text,
	`count` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `final_relics` (
	`run_id` text NOT NULL,
	`relic_id` text NOT NULL,
	`floor_added_to_deck` integer,
	PRIMARY KEY(`run_id`, `relic_id`)
);
--> statement-breakpoint
CREATE TABLE `map_points` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`ordinal` integer NOT NULL,
	`act_index` integer NOT NULL,
	`floor_in_act` integer NOT NULL,
	`map_point_type` text NOT NULL,
	`current_hp` integer,
	`max_hp` integer,
	`current_gold` integer,
	`damage_taken` integer,
	`hp_healed` integer,
	`gold_gained` integer,
	`gold_spent` integer,
	`gold_stolen` integer
);
--> statement-breakpoint
CREATE TABLE `relic_events` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`map_point_id` text NOT NULL,
	`floor` integer NOT NULL,
	`relic_id` text NOT NULL,
	`was_picked` integer NOT NULL,
	`source` text
);
--> statement-breakpoint
CREATE TABLE `rooms` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`map_point_id` text NOT NULL,
	`ordinal` integer NOT NULL,
	`room_type` text NOT NULL,
	`model_id` text,
	`monster_ids` text,
	`turns_taken` integer
);
--> statement-breakpoint
CREATE TABLE `runs` (
	`id` text PRIMARY KEY NOT NULL,
	`steam_id` text NOT NULL,
	`seed` text NOT NULL,
	`start_time` integer NOT NULL,
	`run_time` integer NOT NULL,
	`build_id` text NOT NULL,
	`game_mode` text NOT NULL,
	`schema_version` integer,
	`platform_type` text,
	`character` text NOT NULL,
	`ascension` integer NOT NULL,
	`win` integer NOT NULL,
	`was_abandoned` integer NOT NULL,
	`killed_by_encounter` text NOT NULL,
	`killed_by_event` text NOT NULL,
	`acts_reached` integer NOT NULL,
	`floors_reached` integer NOT NULL,
	`final_hp` integer,
	`final_max_hp` integer,
	`final_gold` integer,
	`acts` text NOT NULL,
	`modifiers` text,
	`r2_key` text,
	`imported_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `users` (
	`steam_id` text PRIMARY KEY NOT NULL,
	`persona_name` text,
	`avatar_url` text,
	`created_at` integer NOT NULL,
	`last_login_at` integer
);
