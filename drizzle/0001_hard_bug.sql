CREATE TABLE `quarter_metrics` (
	`quarter` text NOT NULL,
	`region` text NOT NULL,
	`assigned` integer,
	`meeting_1` integer,
	`meeting_2` integer,
	`lesson_sessions` integer,
	`teaching_stores` integer,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`quarter`, `region`)
);
