CREATE TABLE `lease_terms_change` (
	`id` text PRIMARY KEY NOT NULL,
	`move_id` text NOT NULL,
	`questions` text NOT NULL,
	`changed_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`applied_at` text,
	FOREIGN KEY (`move_id`) REFERENCES `move`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `lease_terms_change_pending_idx` ON `lease_terms_change` (`move_id`,`applied_at`);