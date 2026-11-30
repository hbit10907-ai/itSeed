CREATE TABLE `region_metrics` (
	`region` text PRIMARY KEY NOT NULL,
	`stores` integer NOT NULL,
	`assigned` integer NOT NULL,
	`completed` integer NOT NULL,
	`updated_at` text NOT NULL
);
