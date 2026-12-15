ALTER TABLE "users"
ADD COLUMN "processing_seconds_used" INTEGER NOT NULL DEFAULT 0;

UPDATE "users" AS u
SET "processing_seconds_used" = COALESCE((
  SELECT SUM(m."duration_sec")::INTEGER
  FROM "meetings" AS m
  WHERE m."user_id" = u."id" AND m."duration_sec" IS NOT NULL
), 0);
