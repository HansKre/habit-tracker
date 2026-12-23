ALTER TABLE `habits` ADD `tracking_start_date` text;--> statement-breakpoint
UPDATE `habits` SET `tracking_start_date` = max(date(`created_at` / 1000, 'unixepoch'), '2026-01-01') WHERE `tracking_start_date` IS NULL;
