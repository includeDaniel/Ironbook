CREATE TABLE `sync_state` (
	`table_name` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`pushed_until` integer DEFAULT 0 NOT NULL,
	`pulled_until` text
);
