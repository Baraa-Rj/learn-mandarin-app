-- CreateTable
CREATE TABLE "XpEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "refId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "day" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "XpEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UserAchievement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "unlockedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserAchievement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Profile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "startedFromZero" BOOLEAN NOT NULL DEFAULT true,
    "learningGoal" TEXT NOT NULL DEFAULT 'general',
    "dailyMinutes" INTEGER NOT NULL DEFAULT 20,
    "pinyinMode" TEXT NOT NULL DEFAULT 'always',
    "overallLevel" INTEGER NOT NULL DEFAULT 0,
    "listeningLevel" INTEGER NOT NULL DEFAULT 0,
    "speakingLevel" INTEGER NOT NULL DEFAULT 0,
    "readingLevel" INTEGER NOT NULL DEFAULT 0,
    "writingLevel" INTEGER NOT NULL DEFAULT 0,
    "pronunciationLevel" INTEGER NOT NULL DEFAULT 0,
    "grammarMastery" INTEGER NOT NULL DEFAULT 0,
    "vocabularySize" INTEGER NOT NULL DEFAULT 0,
    "charactersKnown" INTEGER NOT NULL DEFAULT 0,
    "conversationMins" INTEGER NOT NULL DEFAULT 0,
    "listeningMins" INTEGER NOT NULL DEFAULT 0,
    "studyStreak" INTEGER NOT NULL DEFAULT 0,
    "longestStreak" INTEGER NOT NULL DEFAULT 0,
    "lastStudiedOn" DATETIME,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Profile" ("charactersKnown", "conversationMins", "createdAt", "dailyMinutes", "grammarMastery", "id", "lastStudiedOn", "learningGoal", "listeningLevel", "listeningMins", "overallLevel", "pinyinMode", "pronunciationLevel", "readingLevel", "speakingLevel", "startedFromZero", "studyStreak", "updatedAt", "userId", "vocabularySize", "writingLevel") SELECT "charactersKnown", "conversationMins", "createdAt", "dailyMinutes", "grammarMastery", "id", "lastStudiedOn", "learningGoal", "listeningLevel", "listeningMins", "overallLevel", "pinyinMode", "pronunciationLevel", "readingLevel", "speakingLevel", "startedFromZero", "studyStreak", "updatedAt", "userId", "vocabularySize", "writingLevel" FROM "Profile";
DROP TABLE "Profile";
ALTER TABLE "new_Profile" RENAME TO "Profile";
CREATE UNIQUE INDEX "Profile_userId_key" ON "Profile"("userId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "XpEvent_userId_day_idx" ON "XpEvent"("userId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "XpEvent_userId_source_refId_key" ON "XpEvent"("userId", "source", "refId");

-- CreateIndex
CREATE INDEX "UserAchievement_userId_idx" ON "UserAchievement"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserAchievement_userId_key_key" ON "UserAchievement"("userId", "key");
