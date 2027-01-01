CREATE TABLE "AiCredential" (
  "id" TEXT PRIMARY KEY, "name" TEXT NOT NULL UNIQUE, "secret" TEXT NOT NULL,
  "digest" TEXT NOT NULL UNIQUE, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "AiSettings" (
  "id" TEXT PRIMARY KEY DEFAULT 'tutor', "keyId" TEXT, "model" TEXT NOT NULL DEFAULT 'Qwen3.5-4B',
  "maxTokens" INTEGER NOT NULL DEFAULT 2450, "timeout" INTEGER NOT NULL DEFAULT 120
);
INSERT INTO "AiSettings" ("id") VALUES ('tutor');
CREATE TABLE "AiCall" (
  "id" TEXT PRIMARY KEY, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "day" TEXT NOT NULL, "task" TEXT NOT NULL, "model" TEXT NOT NULL, "keyId" TEXT,
  "success" BOOLEAN NOT NULL, "elapsed" INTEGER NOT NULL, "input" INTEGER, "output" INTEGER, "reason" TEXT
);
CREATE INDEX "AiCall_day_idx" ON "AiCall" ("day");
CREATE INDEX "AiCall_keyId_createdAt_idx" ON "AiCall" ("keyId","createdAt");
-- Önceki yerel isteklerin süre ve sonuçlarını koru. Token sayıları bilinmiyor.
INSERT INTO "AiCall" ("id","createdAt","day","task","model","success","elapsed")
SELECT "id", "createdAt", to_char("createdAt" + interval '3 hours','YYYY-MM-DD'),
       split_part("detail",' · ',1), 'Qwen3.5-4B', "action" = 'api.basarili',
       substring("detail" from '([0-9]{1,8}) ms$')::int
FROM "AuditLog" WHERE "action" IN ('api.basarili','api.hata') AND "detail" ~ '[0-9]+ ms$';
