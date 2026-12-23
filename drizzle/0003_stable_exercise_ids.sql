-- Bundled exercises get the same id on every device ("fedb:" + free-exercise-db id),
-- so synced routines and workouts point at the same exercise everywhere.
-- Foreign keys are checked at commit, after every reference has moved.
PRAGMA defer_foreign_keys = ON;
--> statement-breakpoint
UPDATE `routine_exercise` SET `exercise_id` = (
  SELECT 'fedb:' || `source_id` FROM `exercise` WHERE `exercise`.`id` = `routine_exercise`.`exercise_id`
) WHERE `exercise_id` IN (SELECT `id` FROM `exercise` WHERE `source_id` IS NOT NULL);
--> statement-breakpoint
UPDATE `session_exercise` SET `exercise_id` = (
  SELECT 'fedb:' || `source_id` FROM `exercise` WHERE `exercise`.`id` = `session_exercise`.`exercise_id`
) WHERE `exercise_id` IN (SELECT `id` FROM `exercise` WHERE `source_id` IS NOT NULL);
--> statement-breakpoint
UPDATE `personal_record` SET `exercise_id` = (
  SELECT 'fedb:' || `source_id` FROM `exercise` WHERE `exercise`.`id` = `personal_record`.`exercise_id`
) WHERE `exercise_id` IN (SELECT `id` FROM `exercise` WHERE `source_id` IS NOT NULL);
--> statement-breakpoint
UPDATE `exercise` SET `id` = 'fedb:' || `source_id` WHERE `source_id` IS NOT NULL;
