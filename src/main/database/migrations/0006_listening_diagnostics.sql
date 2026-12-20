CREATE TABLE `listening_diagnostics` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`set_id` text NOT NULL,
	`level` text NOT NULL,
	`recognition_score` integer NOT NULL,
	`segmentation_score` integer NOT NULL,
	`comprehension_score` integer NOT NULL,
	`speed_score` integer NOT NULL,
	`overall_score` integer NOT NULL,
	`primary_bottleneck` text NOT NULL,
	`speed_outcome` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `listening_diagnostics_created_idx` ON `listening_diagnostics` (`created_at`);
