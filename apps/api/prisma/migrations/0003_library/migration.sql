ALTER TABLE "Workspace" ADD COLUMN "saved" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Question" ADD COLUMN "explanation" TEXT;
CREATE INDEX "Workspace_userId_saved_idx" ON "Workspace"("userId","saved");