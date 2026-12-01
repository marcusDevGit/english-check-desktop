ALTER TABLE `practice_items` ADD `fsrs_state` text DEFAULT 'new' NOT NULL;
--> statement-breakpoint
ALTER TABLE `practice_items` ADD `fsrs_stability` real DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `practice_items` ADD `fsrs_difficulty` real DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `practice_items` ADD `fsrs_reps` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `practice_items` ADD `fsrs_lapses` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `practice_items` ADD `last_reviewed_at` text;
--> statement-breakpoint
UPDATE `practice_items`
SET
  `fsrs_reps` = `attempts_count`,
  `fsrs_state` = CASE WHEN COALESCE(`last_score`, 0) >= 80 THEN 'review' ELSE 'learning' END,
  `fsrs_stability` = CASE
    WHEN COALESCE(`last_score`, 0) >= 92 THEN 6.0
    WHEN COALESCE(`last_score`, 0) >= 80 THEN 3.0
    WHEN COALESCE(`last_score`, 0) >= 68 THEN 1.0
    ELSE 0.4
  END,
  `fsrs_difficulty` = 5.0
WHERE `attempts_count` > 0 AND `fsrs_reps` = 0;
