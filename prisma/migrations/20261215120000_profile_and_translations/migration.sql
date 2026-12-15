ALTER TABLE "users"
ADD COLUMN "first_name" TEXT,
ADD COLUMN "last_name" TEXT,
ADD COLUMN "job_title" TEXT,
ADD COLUMN "preferred_language" TEXT NOT NULL DEFAULT 'ru',
ADD COLUMN "avatar_path" TEXT;

CREATE TABLE "meeting_translations" (
    "id" UUID NOT NULL,
    "meeting_id" UUID NOT NULL,
    "target_language" TEXT NOT NULL,
    "source_summary_hash" TEXT,
    "summary" TEXT,
    "source_transcript_hash" TEXT,
    "transcript" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "meeting_translations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "meeting_translations_meeting_id_target_language_key"
ON "meeting_translations"("meeting_id", "target_language");

ALTER TABLE "meeting_translations"
ADD CONSTRAINT "meeting_translations_meeting_id_fkey"
FOREIGN KEY ("meeting_id") REFERENCES "meetings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
