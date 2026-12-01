CREATE TABLE `lesson_activity_attempts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`activity_id` integer NOT NULL,
	`activity_type` text NOT NULL,
	`payload_json` text NOT NULL,
	`score` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`activity_id`) REFERENCES `lesson_activities`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `lesson_activity_attempts_activity_created_idx` ON `lesson_activity_attempts` (`activity_id`,`created_at`);