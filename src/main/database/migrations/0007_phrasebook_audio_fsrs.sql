ALTER TABLE `saved_phrases` ADD `audio_attempts_count` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `saved_phrases` ADD `audio_correct_count` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `saved_phrases` ADD `next_review_at` text;
--> statement-breakpoint
ALTER TABLE `saved_phrases` ADD `fsrs_state` text DEFAULT 'new' NOT NULL;
--> statement-breakpoint
ALTER TABLE `saved_phrases` ADD `fsrs_stability` real DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `saved_phrases` ADD `fsrs_difficulty` real DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `saved_phrases` ADD `fsrs_reps` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `saved_phrases` ADD `fsrs_lapses` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `saved_phrases` ADD `last_reviewed_at` text;
--> statement-breakpoint
CREATE INDEX `saved_phrases_next_review_idx` ON `saved_phrases` (`next_review_at`);
