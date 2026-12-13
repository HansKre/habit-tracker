ALTER TABLE `habit_entries` ADD `count` integer;--> statement-breakpoint
ALTER TABLE `habits` ADD `habit_type` text DEFAULT 'comment' NOT NULL;