export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_MAX_FAILURES_EMAIL = 5;
export const LOGIN_MAX_FAILURES_IP = 15;

export type LoginFailure = {
  created_at: Date;
};

export function normalizeLoginEmail(email: string) {
  return email.trim().toLowerCase();
}

export function lockRetryAfterMs(
  failures: LoginFailure[],
  maxFailures: number,
  windowMs = LOGIN_WINDOW_MS,
  now = Date.now()
) {
  const since = now - windowMs;
  const inWindow = failures
    .filter((item) => item.created_at.getTime() > since)
    .sort((a, b) => a.created_at.getTime() - b.created_at.getTime());

  if (inWindow.length < maxFailures) return 0;

  const burstStart = inWindow[inWindow.length - maxFailures].created_at.getTime();
  return Math.max(0, burstStart + windowMs - now);
}

export function loginLock(params: {
  emailFailures: LoginFailure[];
  ipFailures: LoginFailure[];
  now?: number;
}) {
  const now = params.now ?? Date.now();
  const waitMs = Math.max(
    lockRetryAfterMs(
      params.emailFailures,
      LOGIN_MAX_FAILURES_EMAIL,
      LOGIN_WINDOW_MS,
      now
    ),
    lockRetryAfterMs(
      params.ipFailures,
      LOGIN_MAX_FAILURES_IP,
      LOGIN_WINDOW_MS,
      now
    )
  );
  return {
    locked: waitMs > 0,
    retryAfterSec: Math.ceil(waitMs / 1000),
  };
}

export function loginLockMessage(retryAfterSec: number) {
  if (retryAfterSec >= 60) {
    const minutes = Math.ceil(retryAfterSec / 60);
    return `Muitas tentativas. Aguarde ${minutes} minuto${minutes === 1 ? "" : "s"} para tentar de novo.`;
  }
  const seconds = Math.max(1, retryAfterSec);
  return `Muitas tentativas. Aguarde ${seconds} segundo${seconds === 1 ? "" : "s"} para tentar de novo.`;
}

export function clientIpFromHeaders(headersList: {
  get(name: string): string | null;
}) {
  const edgeIp = headersList.get("cf-connecting-ip")?.trim();
  if (edgeIp) return edgeIp.slice(0, 64);
  const real = headersList.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 64);
  const forwarded = headersList.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded.slice(0, 64);
  return "0.0.0.0";
}
