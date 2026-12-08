CREATE TABLE `saved_phrases` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`phrase` text NOT NULL,
	`normalized_phrase` text NOT NULL,
	`ipa` text,
	`meaning_pt` text,
	`tag` text DEFAULT 'general' NOT NULL,
	`source` text DEFAULT 'manual' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `saved_phrases_normalized_idx` ON `saved_phrases` (`normalized_phrase`);
--> statement-breakpoint
CREATE INDEX `saved_phrases_tag_idx` ON `saved_phrases` (`tag`);
