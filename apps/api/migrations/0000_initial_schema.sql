CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`renter_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`renter_id`) REFERENCES `renter`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `account_renter_idx` ON `account` (`renter_id`);--> statement-breakpoint
CREATE TABLE `reminder_channel` (
	`id` text PRIMARY KEY NOT NULL,
	`renter_id` text NOT NULL,
	`kind` text NOT NULL,
	`endpoint` text NOT NULL,
	`keys` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`renter_id`) REFERENCES `renter`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "reminder_channel_kind_check" CHECK("reminder_channel"."kind" IN ('email', 'push'))
);
--> statement-breakpoint
CREATE INDEX `reminder_channel_renter_idx` ON `reminder_channel` (`renter_id`);--> statement-breakpoint
CREATE TABLE `renter` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`time_zone` text DEFAULT 'America/Chicago' NOT NULL,
	`quiet_from` text,
	`quiet_until` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `renter_email_unique` ON `renter` (`email`);--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`token` text NOT NULL,
	`renter_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`renter_id`) REFERENCES `renter`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE INDEX `session_renter_idx` ON `session` (`renter_id`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `deposit_case` (
	`id` text PRIMARY KEY NOT NULL,
	`move_id` text NOT NULL,
	`amount_cents` integer,
	`moved_out_on` text NOT NULL,
	`due_by` text NOT NULL,
	`received_cents` integer,
	`received_on` text,
	`status` text DEFAULT 'waiting' NOT NULL,
	FOREIGN KEY (`move_id`) REFERENCES `move`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "deposit_case_status_check" CHECK("deposit_case"."status" IN ('waiting', 'received', 'closed')),
	CONSTRAINT "deposit_case_amount_check" CHECK("deposit_case"."amount_cents" IS NULL OR "deposit_case"."amount_cents" >= 0),
	CONSTRAINT "deposit_case_received_check" CHECK("deposit_case"."received_cents" IS NULL OR "deposit_case"."received_cents" >= 0),
	CONSTRAINT "deposit_case_moved_out_check" CHECK("deposit_case"."moved_out_on" GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
	CONSTRAINT "deposit_case_due_by_check" CHECK("deposit_case"."due_by" GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `deposit_case_move_id_unique` ON `deposit_case` (`move_id`);--> statement-breakpoint
CREATE TABLE `photo` (
	`id` text PRIMARY KEY NOT NULL,
	`move_id` text NOT NULL,
	`room` text NOT NULL,
	`r2_key` text NOT NULL,
	`taken_at` text NOT NULL,
	FOREIGN KEY (`move_id`) REFERENCES `move`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `photo_r2_key_unique` ON `photo` (`r2_key`);--> statement-breakpoint
CREATE INDEX `photo_move_idx` ON `photo` (`move_id`);--> statement-breakpoint
CREATE TABLE `job` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`payload` text NOT NULL,
	`run_at` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`claimed_at` text,
	`last_error` text,
	`idempotency_key` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	CONSTRAINT "job_status_check" CHECK("job"."status" IN ('queued', 'running', 'done', 'failed')),
	CONSTRAINT "job_attempts_check" CHECK("job"."attempts" IS NULL OR "job"."attempts" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `job_idempotency_key_unique` ON `job` (`idempotency_key`);--> statement-breakpoint
CREATE INDEX `job_due_idx` ON `job` (`status`,`run_at`);--> statement-breakpoint
CREATE TABLE `home` (
	`id` text PRIMARY KEY NOT NULL,
	`move_id` text NOT NULL,
	`role` text NOT NULL,
	`address` text NOT NULL,
	`lat` real,
	`lng` real,
	`state` text NOT NULL,
	FOREIGN KEY (`move_id`) REFERENCES `move`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "home_role_check" CHECK("home"."role" IN ('old', 'new')),
	CONSTRAINT "home_state_check" CHECK("home"."state" GLOB '[A-Z][A-Z]')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `home_move_role_unique` ON `home` (`move_id`,`role`);--> statement-breakpoint
CREATE TABLE `lease_answer` (
	`id` text PRIMARY KEY NOT NULL,
	`move_id` text NOT NULL,
	`question` text NOT NULL,
	`value` text,
	`not_stated` integer DEFAULT false NOT NULL,
	`answered_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`move_id`) REFERENCES `move`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "lease_answer_question_check" CHECK("lease_answer"."question" IN ('lease_end', 'notice_days', 'notice_method', 'deposit', 'cleaning_rules', 'walkthrough')),
	CONSTRAINT "lease_answer_value_check" CHECK(("lease_answer"."not_stated" = 1 AND "lease_answer"."value" IS NULL) OR ("lease_answer"."not_stated" = 0 AND "lease_answer"."value" IS NOT NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lease_answer_move_question_unique` ON `lease_answer` (`move_id`,`question`);--> statement-breakpoint
CREATE TABLE `move` (
	`id` text PRIMARY KEY NOT NULL,
	`renter_id` text NOT NULL,
	`moving_day` text NOT NULL,
	`move_out` text,
	`status` text DEFAULT 'planning' NOT NULL,
	`has_pets` integer DEFAULT false NOT NULL,
	`distance_over_100_miles` integer DEFAULT false NOT NULL,
	`budget_cents` integer,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`renter_id`) REFERENCES `renter`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "move_status_check" CHECK("move"."status" IN ('planning', 'moved', 'closed')),
	CONSTRAINT "move_moving_day_check" CHECK("move"."moving_day" GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
	CONSTRAINT "move_budget_check" CHECK("move"."budget_cents" IS NULL OR "move"."budget_cents" >= 0)
);
--> statement-breakpoint
CREATE INDEX `move_renter_idx` ON `move` (`renter_id`);--> statement-breakpoint
CREATE TABLE `reminder` (
	`id` text PRIMARY KEY NOT NULL,
	`move_id` text NOT NULL,
	`task_id` text,
	`fire_at` text NOT NULL,
	`channel` text NOT NULL,
	`status` text DEFAULT 'scheduled' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`last_error` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`move_id`) REFERENCES `move`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`task_id`) REFERENCES `task`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "reminder_channel_check" CHECK("reminder"."channel" IN ('email', 'push')),
	CONSTRAINT "reminder_status_check" CHECK("reminder"."status" IN ('scheduled', 'sent', 'failed', 'dismissed')),
	CONSTRAINT "reminder_attempts_check" CHECK("reminder"."attempts" IS NULL OR "reminder"."attempts" >= 0)
);
--> statement-breakpoint
CREATE INDEX `reminder_due_idx` ON `reminder` (`status`,`fire_at`);--> statement-breakpoint
CREATE TABLE `task` (
	`id` text PRIMARY KEY NOT NULL,
	`move_id` text NOT NULL,
	`template_id` text,
	`origin` text NOT NULL,
	`title` text NOT NULL,
	`why` text NOT NULL,
	`how_to` text NOT NULL,
	`anchor` text NOT NULL,
	`offset_days` integer NOT NULL,
	`due_date` text NOT NULL,
	`date_source` text NOT NULL,
	`optional` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`snoozed_until` text,
	`edited_by_renter` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`move_id`) REFERENCES `move`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "task_origin_check" CHECK("task"."origin" IN ('core', 'rule', 'library', 'custom')),
	CONSTRAINT "task_anchor_check" CHECK("task"."anchor" IN ('moving_day', 'lease_end', 'move_out')),
	CONSTRAINT "task_status_check" CHECK("task"."status" IN ('open', 'done', 'snoozed', 'dismissed')),
	CONSTRAINT "task_due_date_check" CHECK("task"."due_date" GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
	CONSTRAINT "task_template_check" CHECK(("task"."origin" = 'custom' AND "task"."template_id" IS NULL) OR ("task"."origin" <> 'custom' AND "task"."template_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX `task_move_due_idx` ON `task` (`move_id`,`due_date`);--> statement-breakpoint
CREATE TABLE `state_fact` (
	`state` text NOT NULL,
	`key` text NOT NULL,
	`value` text NOT NULL,
	`summary` text NOT NULL,
	`citation` text NOT NULL,
	`statute_url` text NOT NULL,
	`effective_date` text NOT NULL,
	`version` integer NOT NULL,
	`checked_on` text,
	PRIMARY KEY(`state`, `key`, `version`),
	CONSTRAINT "state_fact_state_check" CHECK("state_fact"."state" GLOB '[A-Z][A-Z]'),
	CONSTRAINT "state_fact_key_check" CHECK("state_fact"."key" IN ('deposit_return_days', 'itemized_deductions', 'forwarding_address', 'bad_faith_penalty', 'normal_wear_and_tear', 'default_notice_period', 'deposit_as_last_month_rent')),
	CONSTRAINT "state_fact_value_check" CHECK(json_valid("state_fact"."value")),
	CONSTRAINT "state_fact_effective_date_check" CHECK("state_fact"."effective_date" GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]')
);
