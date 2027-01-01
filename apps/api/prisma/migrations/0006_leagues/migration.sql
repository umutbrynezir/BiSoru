ALTER TABLE "User" ADD COLUMN league INTEGER NOT NULL DEFAULT 0 CHECK (league BETWEEN 0 AND 3);
CREATE TABLE "LeagueClock" (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  week TEXT NOT NULL
);
CREATE TABLE "LeagueResult" (
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  week TEXT NOT NULL,
  xp INTEGER NOT NULL,
  rank INTEGER NOT NULL,
  total INTEGER NOT NULL,
  tier INTEGER NOT NULL,
  "nextTier" INTEGER NOT NULL,
  PRIMARY KEY ("userId", week)
);

-- Haftalık lig ve diğer dönemler aynı Türkiye takvimini ve XP kaynaklarını kullanır.
CREATE VIEW "XpTimeline" AS
  SELECT "userId", xp, 1 AS badge,
    to_char("earnedAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Istanbul','YYYY-MM-DD') AS day
    FROM "BadgeAward"
  UNION ALL SELECT "userId", xp, 0, date FROM "ActivityXp";
