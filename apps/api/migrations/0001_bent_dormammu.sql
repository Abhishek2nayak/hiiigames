CREATE TABLE `invites` (
	`email` text PRIMARY KEY NOT NULL,
	`role` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `visit_days` (
	`day` text NOT NULL,
	`country` text NOT NULL,
	`visits` integer NOT NULL,
	`visitors` integer NOT NULL,
	`mobile` integer NOT NULL,
	PRIMARY KEY(`day`, `country`)
);
