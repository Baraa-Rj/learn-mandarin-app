import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/db/prisma";
import { SettingsForm } from "@/components/settings/SettingsForm";
import { SoundSettingsForm } from "@/components/settings/SoundSettingsForm";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/settings");

  const profile = await prisma.profile.findUnique({
    where: { userId: session.user.id },
  });
  if (!profile) redirect("/login");

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>
      <SettingsForm
        initial={{
          pinyinMode: profile.pinyinMode as "always" | "on_request" | "never",
          dailyMinutes: profile.dailyMinutes,
          learningGoal: profile.learningGoal,
        }}
      />

      <h2 className="text-lg font-semibold mt-8 mb-3">Sound</h2>
      <SoundSettingsForm />
    </div>
  );
}
