CREATE TABLE "ActivityXp" (
 "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "key" TEXT NOT NULL,
 "date" TEXT NOT NULL,
 "kind" TEXT NOT NULL,
 xp INTEGER NOT NULL CHECK(xp > 0),
 announced BOOLEAN NOT NULL DEFAULT false,
 PRIMARY KEY ("userId","key")
);
CREATE INDEX "ActivityXp_userId_date_idx" ON "ActivityXp"("userId","date");
-- Eski soru sayılarını çalışılan günde sessizce puanla.
INSERT INTO "ActivityXp" ("userId","key","date","kind",xp,announced)
 SELECT "userId",'history:'||date,date,'answer',answered*5,true FROM "StudyDay" WHERE answered>0;
