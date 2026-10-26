import bcrypt from "bcryptjs";
import { createHmac } from "crypto";

function seasoned(senha: string) {
  const pepper = process.env.PASSWORD_PEPPER;
  if (!pepper) {
    throw new Error("PASSWORD_PEPPER ausente.");
  }
  return createHmac("sha256", pepper).update(senha).digest("hex");
}

export async function hashPassword(senha: string) {
  return bcrypt.hash(seasoned(senha), 10);
}

const LOGIN_TIME_HASH = "$2b$10$sl0jDdONgNW2ZGKvYRLEOelC/mpWWT4Zz.yxTs1vSgf/YQMeb2Xj2";

export async function passwordMatches(senha: string, senhaHash: string) {
  if (await bcrypt.compare(seasoned(senha), senhaHash)) return "atual" as const;
  if (await bcrypt.compare(senha, senhaHash)) return "legado" as const;
  return null;
}

export async function spendPasswordCheck(senha: string) {
  await passwordMatches(senha, LOGIN_TIME_HASH);
}
