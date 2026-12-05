import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../env";
import { HttpError } from "../lib/errors";
import { prisma } from "../prisma";

interface UserRecord {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  password: string;
}

export const publicUser = (u: UserRecord) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  avatar: u.avatar,
});

export const signToken = (id: string) =>
  jwt.sign({}, env.JWT_SECRET, { subject: id, expiresIn: "7d" });

export function verifyToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    return typeof payload === "object" && typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

// Compared against when the email is unknown so response time doesn't reveal which emails exist
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

export async function register(input: { name: string; email: string; password: string }) {
  const password = await bcrypt.hash(input.password, 10);
  try {
    const user = await prisma.user.create({
      data: { name: input.name, email: input.email, password },
    });
    return { token: signToken(user.id), user: publicUser(user) };
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      throw new HttpError(409, "An account with this email already exists.", {
        email: "An account with this email already exists. Log in instead.",
      });
    }
    throw e;
  }
}

export async function login(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const ok = await bcrypt.compare(input.password, user?.password ?? DUMMY_HASH);
  if (!user || !ok) {
    throw new HttpError(401, "That email and password don't match.");
  }
  return { token: signToken(user.id), user: publicUser(user) };
}

export async function me(id: string) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new HttpError(401, "Your session has expired. Log in again.");
  return publicUser(user);
}
