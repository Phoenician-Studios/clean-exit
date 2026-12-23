CREATE TABLE `letter` (
	`id` text PRIMARY KEY NOT NULL,
	`move_id` text NOT NULL,
	`kind` text NOT NULL,
	`template_version` integer NOT NULL,
	`body` text NOT NULL,
	`sent_on` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`move_id`) REFERENCES `move`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "letter_kind_check" CHECK("letter"."kind" IN ('notice', 'utility_shutoff', 'forwarding_address')),
	CONSTRAINT "letter_sent_on_check" CHECK("letter"."sent_on" GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]')
);
--> statement-breakpoint
CREATE INDEX `letter_move_idx` ON `letter` (`move_id`);--> statement-breakpoint
CREATE TABLE `letter_template` (
	`kind` text NOT NULL,
	`version` integer NOT NULL,
	`title` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`optional_fields` text NOT NULL,
	PRIMARY KEY(`kind`, `version`),
	CONSTRAINT "letter_template_kind_check" CHECK("letter_template"."kind" IN ('notice', 'utility_shutoff', 'forwarding_address')),
	CONSTRAINT "letter_template_optional_fields_check" CHECK(json_valid("letter_template"."optional_fields"))
);
