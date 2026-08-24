-- CreateTable
CREATE TABLE "Course" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "Level" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "courseId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "stage" INTEGER NOT NULL DEFAULT 0,
    "order" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "Level_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Lesson" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "levelId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "kind" TEXT NOT NULL DEFAULT 'vocab',
    "order" INTEGER NOT NULL DEFAULT 0,
    "contentJson" TEXT,
    CONSTRAINT "Lesson_levelId_fkey" FOREIGN KEY ("levelId") REFERENCES "Level" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LessonItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "lessonId" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "itemType" TEXT NOT NULL,
    "vocabularyId" TEXT,
    "characterId" TEXT,
    "grammarPointId" TEXT,
    "sentenceId" TEXT,
    "listeningExerciseId" TEXT,
    CONSTRAINT "LessonItem_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LessonItem_vocabularyId_fkey" FOREIGN KEY ("vocabularyId") REFERENCES "Vocabulary" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LessonItem_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LessonItem_grammarPointId_fkey" FOREIGN KEY ("grammarPointId") REFERENCES "GrammarPoint" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LessonItem_sentenceId_fkey" FOREIGN KEY ("sentenceId") REFERENCES "Sentence" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LessonItem_listeningExerciseId_fkey" FOREIGN KEY ("listeningExerciseId") REFERENCES "ListeningExercise" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Vocabulary" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "simplified" TEXT NOT NULL,
    "traditional" TEXT,
    "pinyin" TEXT NOT NULL,
    "tonePattern" TEXT NOT NULL DEFAULT '',
    "definition" TEXT NOT NULL,
    "partOfSpeech" TEXT NOT NULL DEFAULT '',
    "frequencyRank" INTEGER NOT NULL DEFAULT 9999,
    "hskLevel" INTEGER NOT NULL DEFAULT 1,
    "tags" TEXT NOT NULL DEFAULT '[]',
    "collocations" TEXT NOT NULL DEFAULT '[]',
    "synonyms" TEXT NOT NULL DEFAULT '[]',
    "antonyms" TEXT NOT NULL DEFAULT '[]',
    "characterList" TEXT NOT NULL DEFAULT '[]'
);

-- CreateTable
CREATE TABLE "Character" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "hanzi" TEXT NOT NULL,
    "pinyin" TEXT NOT NULL,
    "tone" INTEGER NOT NULL DEFAULT 0,
    "meaning" TEXT NOT NULL,
    "radical" TEXT NOT NULL DEFAULT '',
    "components" TEXT NOT NULL DEFAULT '[]',
    "strokeCount" INTEGER NOT NULL DEFAULT 0,
    "hskLevel" INTEGER NOT NULL DEFAULT 1,
    "frequencyRank" INTEGER NOT NULL DEFAULT 9999,
    "commonWords" TEXT NOT NULL DEFAULT '[]'
);

-- CreateTable
CREATE TABLE "GrammarPoint" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "structure" TEXT NOT NULL DEFAULT '',
    "level" INTEGER NOT NULL DEFAULT 1,
    "order" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "Sentence" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "simplified" TEXT NOT NULL,
    "pinyin" TEXT NOT NULL,
    "english" TEXT NOT NULL,
    "difficulty" INTEGER NOT NULL DEFAULT 1,
    "source" TEXT NOT NULL DEFAULT 'seed',
    "vocabularyId" TEXT,
    "grammarPointId" TEXT,
    CONSTRAINT "Sentence_vocabularyId_fkey" FOREIGN KEY ("vocabularyId") REFERENCES "Vocabulary" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Sentence_grammarPointId_fkey" FOREIGN KEY ("grammarPointId") REFERENCES "GrammarPoint" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Dialogue" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "scenario" TEXT NOT NULL DEFAULT ''
);

-- CreateTable
CREATE TABLE "DialogueLine" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dialogueId" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "speaker" TEXT NOT NULL,
    "simplified" TEXT NOT NULL,
    "pinyin" TEXT NOT NULL,
    "english" TEXT NOT NULL,
    CONSTRAINT "DialogueLine_dialogueId_fkey" FOREIGN KEY ("dialogueId") REFERENCES "Dialogue" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Reading" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "bodySimplified" TEXT NOT NULL,
    "bodyPinyin" TEXT NOT NULL,
    "english" TEXT NOT NULL,
    "wordCount" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "ListeningExercise" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "type" TEXT NOT NULL DEFAULT 'choose_meaning',
    "promptSimplified" TEXT NOT NULL,
    "promptPinyin" TEXT NOT NULL,
    "promptEnglish" TEXT NOT NULL,
    "audioText" TEXT NOT NULL,
    "choices" TEXT NOT NULL DEFAULT '[]',
    "answer" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "ConversationScenario" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "track" TEXT NOT NULL DEFAULT 'everyday',
    "level" INTEGER NOT NULL DEFAULT 1,
    "description" TEXT NOT NULL,
    "systemBrief" TEXT NOT NULL,
    "goals" TEXT NOT NULL DEFAULT '[]',
    "starterSimplified" TEXT NOT NULL,
    "starterPinyin" TEXT NOT NULL,
    "starterEnglish" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Course_slug_key" ON "Course"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Level_slug_key" ON "Level"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Lesson_slug_key" ON "Lesson"("slug");

-- CreateIndex
CREATE INDEX "LessonItem_lessonId_order_idx" ON "LessonItem"("lessonId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "Vocabulary_simplified_key" ON "Vocabulary"("simplified");

-- CreateIndex
CREATE UNIQUE INDEX "Character_hanzi_key" ON "Character"("hanzi");

-- CreateIndex
CREATE UNIQUE INDEX "GrammarPoint_slug_key" ON "GrammarPoint"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Dialogue_slug_key" ON "Dialogue"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Reading_slug_key" ON "Reading"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "ListeningExercise_slug_key" ON "ListeningExercise"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "ConversationScenario_slug_key" ON "ConversationScenario"("slug");
