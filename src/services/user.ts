import bcrypt from "bcryptjs";
import { prisma } from "@/db/prisma";
import { defaultSkills } from "@/domain/profile/defaults";
import type { SignupInput } from "@/domain/profile/types";

export class EmailInUseError extends Error {
  constructor() {
    super("An account with this email already exists.");
    this.name = "EmailInUseError";
  }
}

/**
 * Create a learner: hashed password + default Profile + default macro Skills,
 * all in one transaction so a new user is never left half-provisioned.
 */
export async function createUser(input: SignupInput) {
  const email = input.email.toLowerCase().trim();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new EmailInUseError();

  const passwordHash = await bcrypt.hash(input.password, 12);

  return prisma.user.create({
    data: {
      email,
      name: input.name?.trim() || null,
      passwordHash,
      profile: { create: {} },
      skills: { create: defaultSkills() },
    },
    select: { id: true, email: true, name: true },
  });
}

/** Verify a login. Returns the user (minus hash) on success, else null. */
export async function verifyCredentials(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  });
  if (!user?.passwordHash) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return null;
  return { id: user.id, email: user.email, name: user.name };
}
