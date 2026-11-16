import { vi } from "vitest";

process.env.DATABASE_URL = "postgresql://uaishop:uaishop@localhost:5432/uaishop_test";
process.env.PASSWORD_PEPPER = "pepper-teste-uaishop";
process.env.JWT_SECRET = "jwt-teste-uaishop-chave-longa";
process.env.UPLOAD_KEY = "upload-teste-uaishop-chave-longa";

const state = vi.hoisted(() => ({
  jar: new Map<string, string>(),
  headers: new Map<string, string>(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get(name: string) {
      const value = state.jar.get(name);
      return value ? { name, value } : undefined;
    },
    set(name: string, value: string) {
      state.jar.set(name, value);
    },
    delete(name: string) {
      state.jar.delete(name);
    },
  }),
  headers: async () => ({
    get(name: string) {
      return state.headers.get(name.toLowerCase()) ?? null;
    },
  }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: () => {},
  revalidateTag: () => {},
  updateTag: () => {},
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

export function clearHttpMocks() {
  state.jar.clear();
  state.headers.clear();
}

export function setMockHeader(name: string, value: string) {
  state.headers.set(name.toLowerCase(), value);
}

export function setMockCookie(name: string, value: string) {
  if (value) state.jar.set(name, value);
  else state.jar.delete(name);
}

export function getMockCookie(name: string) {
  return state.jar.get(name);
}

export async function signInAs(user: {
  id: string;
  email: string;
  nome: string;
  isAdmin?: boolean;
}) {
  const { encrypt } = await import("@/lib/auth");
  const token = await encrypt({
    userId: user.id,
    email: user.email,
    nome: user.nome,
    isAdmin: user.isAdmin,
  });
  state.jar.set("session", token);
}
