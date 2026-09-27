import { describe, expect, it } from "vitest";
import {
  LOGIN_MAX_FAILURES_EMAIL,
  LOGIN_MAX_FAILURES_IP,
  LOGIN_WINDOW_MS,
  clientIpFromHeaders,
  lockRetryAfterMs,
  loginLock,
  loginLockMessage,
  normalizeLoginEmail,
} from "@/lib/loginThrottle";

const NOW = 1_700_000_000_000;

function failuresAt(times: number[]) {
  return times.map((time) => ({ created_at: new Date(time) }));
}

describe("normalizeLoginEmail", () => {
  it("tira espaço e põe em minúsculas", () => {
    expect(normalizeLoginEmail("  Pedro@UaiShop.com.br ")).toBe("pedro@uaishop.com.br");
  });
});

describe("lockRetryAfterMs", () => {
  it("não trava antes de atingir o limite", () => {
    const times = [NOW - 1_000, NOW - 2_000, NOW - 3_000, NOW - 4_000];
    expect(lockRetryAfterMs(failuresAt(times), LOGIN_MAX_FAILURES_EMAIL, LOGIN_WINDOW_MS, NOW)).toBe(0);
  });

  it("ignora falha fora da janela e trava a partir da quinta recente", () => {
    const antiga = NOW - LOGIN_WINDOW_MS;
    const recentes = [1, 2, 3, 4, 5].map((n) => NOW - n * 1_000);
    const wait = lockRetryAfterMs(
      failuresAt([antiga, ...recentes]),
      LOGIN_MAX_FAILURES_EMAIL,
      LOGIN_WINDOW_MS,
      NOW
    );
    expect(wait).toBe(LOGIN_WINDOW_MS - 5_000);
  });
});

describe("loginLock", () => {
  it("usa a espera maior entre e-mail e IP", () => {
    const email = failuresAt([1, 2, 3, 4, 5].map((n) => NOW - n * 60_000));
    const ip = failuresAt(Array.from({ length: LOGIN_MAX_FAILURES_IP }, (_, n) => NOW - (n + 1) * 1_000));
    const lock = loginLock({ emailFailures: email, ipFailures: ip, now: NOW });
    expect(lock.locked).toBe(true);
    expect(lock.retryAfterSec).toBe(Math.ceil((LOGIN_WINDOW_MS - 15_000) / 1000));
  });

  it("libera quando nenhuma das duas cotas estourou", () => {
    expect(
      loginLock({
        emailFailures: [],
        ipFailures: [],
      }).locked
    ).toBe(false);
    expect(
      loginLock({
        emailFailures: failuresAt([NOW - 1_000]),
        ipFailures: [],
        now: NOW,
      })
    ).toEqual({ locked: false, retryAfterSec: 0 });
  });
});

describe("loginLockMessage", () => {
  it("fala em minutos ou segundos, no singular e no plural", () => {
    expect(loginLockMessage(60)).toBe(
      "Muitas tentativas. Aguarde 1 minuto para tentar de novo."
    );
    expect(loginLockMessage(61)).toBe(
      "Muitas tentativas. Aguarde 2 minutos para tentar de novo."
    );
    expect(loginLockMessage(1)).toBe(
      "Muitas tentativas. Aguarde 1 segundo para tentar de novo."
    );
    expect(loginLockMessage(0)).toBe(
      "Muitas tentativas. Aguarde 1 segundo para tentar de novo."
    );
    expect(loginLockMessage(45)).toContain("45 segundos");
  });
});

describe("clientIpFromHeaders", () => {
  function headers(values: Record<string, string | null>) {
    return { get: (name: string) => values[name] ?? null };
  }

  it("prefere o IP da borda, depois o real e o primeiro do encaminhado", () => {
    expect(
      clientIpFromHeaders(
        headers({
          "cf-connecting-ip": " 203.0.113.8 ",
          "x-real-ip": "198.51.100.2",
          "x-forwarded-for": "192.0.2.1, 10.0.0.1",
        })
      )
    ).toBe("203.0.113.8");
    expect(clientIpFromHeaders(headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(
      clientIpFromHeaders(headers({ "x-forwarded-for": "192.0.2.1, 10.0.0.1" }))
    ).toBe("192.0.2.1");
  });

  it("corta IP longo e cai no endereço padrão", () => {
    expect(clientIpFromHeaders(headers({ "x-real-ip": "a".repeat(80) }))).toHaveLength(64);
    expect(clientIpFromHeaders(headers({}))).toBe("0.0.0.0");
    expect(clientIpFromHeaders(headers({ "x-forwarded-for": "   " }))).toBe("0.0.0.0");
  });
});
