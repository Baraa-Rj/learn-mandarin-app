-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Mistake" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "pattern" TEXT NOT NULL DEFAULT '',
    "itemType" TEXT NOT NULL DEFAULT '',
    "itemId" TEXT NOT NULL DEFAULT '',
    "targetTone" INTEGER,
    "frequency" INTEGER NOT NULL DEFAULT 1,
    "severity" TEXT NOT NULL DEFAULT 'medium',
    "source" TEXT NOT NULL DEFAULT 'exercise',
    "exampleWrong" TEXT,
    "exampleRight" TEXT,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Mistake_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Mistake" ("createdAt", "exampleRight", "exampleWrong", "frequency", "id", "itemId", "itemType", "pattern", "resolved", "severity", "source", "type", "updatedAt", "userId") SELECT "createdAt", "exampleRight", "exampleWrong", "frequency", "id", coalesce("itemId", '') AS "itemId", coalesce("itemType", '') AS "itemType", "pattern", "resolved", "severity", "source", "type", "updatedAt", "userId" FROM "Mistake";
DROP TABLE "Mistake";
ALTER TABLE "new_Mistake" RENAME TO "Mistake";
CREATE INDEX "Mistake_userId_resolved_idx" ON "Mistake"("userId", "resolved");
CREATE INDEX "Mistake_userId_itemType_itemId_idx" ON "Mistake"("userId", "itemType", "itemId");
CREATE UNIQUE INDEX "Mistake_userId_type_itemType_itemId_pattern_key" ON "Mistake"("userId", "type", "itemType", "itemId", "pattern");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
