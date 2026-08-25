import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/db/prisma";
import { getLessonStudy } from "@/services/learn";
import { StartReviewsButton } from "@/components/study/StartReviewsButton";
import { SpeakButton } from "@/components/audio/SpeakButton";
import { Markdown } from "@/components/content/Markdown";
import { PinyinText } from "@/components/PinyinText";
import type { PinyinMode } from "@/domain/profile/types";

export default async function LessonStudyPage({
  params,
}: PageProps<"/learn/[slug]">) {
  const session = await auth();
  const { slug } = await params;
  if (!session?.user?.id) redirect(`/login?callbackUrl=/learn/${slug}`);

  const lesson = await getLessonStudy(slug);
  if (!lesson) notFound();

  // Pinyin scaffolding (§7): in "never" mode, fade pinyin from study material so
  // the learner reads characters directly. Pinyin remains available in the
  // dictionary and via audio.
  const profile = await prisma.profile.findUnique({
    where: { userId: session.user.id },
    select: { pinyinMode: true },
  });
  const pinyinMode = (profile?.pinyinMode ?? "always") as PinyinMode;
  const showPinyin = pinyinMode !== "never";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/learn" className="text-sm text-[var(--accent)]">
        ← All lessons
      </Link>
      <h1 className="text-2xl font-bold mt-2">{lesson.title}</h1>
      <p className="text-[var(--muted)] mt-1">{lesson.summary}</p>

      {/* Foundation explainer (Stage 0) */}
      {lesson.foundation && (
        <div className="mt-6 space-y-4">
          {lesson.foundation.map((section) => (
            <div key={section.heading} className="card">
              <h3 className="font-semibold">{section.heading}</h3>
              <Markdown text={section.body} className="mt-1 text-sm" />
              {section.examples && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {section.examples.map((ex, i) => (
                    <div
                      key={i}
                      className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-sm"
                    >
                      <span className="hanzi text-lg mr-2">{ex.text}</span>
                      <span className="text-[var(--muted)]">{ex.note}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Content items */}
      {lesson.items.length > 0 && (
        <div className="mt-6 space-y-3">
          {lesson.items.map((item) => (
            <div key={`${item.itemType}-${item.id}`} className="card">
              <div className="flex items-baseline gap-3 flex-wrap">
                {/* Canonical scaffolding pinyin: honours always/on_request/never
                    (§7). Character always shows; pinyin fades with the mode. */}
                <PinyinText
                  hanzi={item.primary}
                  pinyin={item.pinyin}
                  mode={pinyinMode}
                  hanziClassName="hanzi text-2xl font-semibold"
                />
                <span className="text-[var(--muted)]">{item.meaning}</span>
                <span className="pill ml-auto">{item.itemType}</span>
              </div>

              {(item.itemType === "vocabulary" ||
                item.itemType === "character" ||
                item.itemType === "listening" ||
                item.itemType === "sentence") && (
                <div className="mt-2">
                  <SpeakButton text={item.primary} />
                </div>
              )}

              {item.extra?.structure && (
                <p className="mt-2 text-sm">
                  <span className="text-[var(--muted)]">Structure: </span>
                  <code>{item.extra.structure}</code>
                </p>
              )}
              {item.extra?.strokeCount ? (
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {item.extra.strokeCount} strokes
                  {item.extra.components?.length
                    ? ` · components: ${item.extra.components.join(" ")}`
                    : ""}
                </p>
              ) : null}
              {item.extra?.examples && item.extra.examples.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {item.extra.examples.map((ex, i) => (
                    <li key={i} className="text-sm">
                      <span className="hanzi">{ex.simplified}</span>{" "}
                      {showPinyin && (
                        <span className="text-[var(--accent)]">{ex.pinyin}</span>
                      )}{" "}
                      <span className="text-[var(--muted)]">— {ex.english}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 border-t border-[var(--border)] pt-6 space-y-4">
        <p className="text-sm text-[var(--muted)]">
          Progression: study above → <strong>practice</strong> with active recall
          → add to your spaced-repetition <strong>review</strong> deck (§43).
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <StartReviewsButton lessonId={lesson.id} />
          {lesson.items.some((i) => i.itemType === "vocabulary") && (
            <Link href={`/learn/${lesson.slug}/practice`} className="btn btn-accent">
              Practice exercises →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
