import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { User } from "../../shared/schemas.ts";
import type { Store } from "../store/store.ts";

export const SESSION_SECONDS = 7 * 24 * 60 * 60;

/** Where the browser keeps the token. The tests use their own version. */
export type SessionCookie = {
  read: (c: Context) => string | undefined;
  write: (c: Context, token: string) => void;
  clear: (c: Context) => void;
};

export function createHttpCookie(secure: boolean): SessionCookie {
  const name = secure ? "__Host-session" : "session";
  const options = { path: "/", httpOnly: true, sameSite: "Lax", secure } as const;
  return {
    read: (c) => getCookie(c, name),
    write: (c, token) => setCookie(c, name, token, { ...options, maxAge: SESSION_SECONDS }),
    clear: (c) => void deleteCookie(c, name, options),
  };
}

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

async function hashToken(token: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return toHex(new Uint8Array(hash));
}

export function createSessions(store: Store, cookie: SessionCookie) {
  return {
    start: async (c: Context, user: User) => {
      const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
      await store.createSession(
        await hashToken(token),
        user.id,
        Date.now() + SESSION_SECONDS * 1000,
      );
      cookie.write(c, token);
    },
    findUser: async (c: Context): Promise<User | null> => {
      const token = cookie.read(c);
      return token ? store.findSessionUser(await hashToken(token), Date.now()) : null;
    },
    end: async (c: Context) => {
      const token = cookie.read(c);
      if (token) await store.deleteSession(await hashToken(token));
      cookie.clear(c);
    },
  };
}
export type Sessions = ReturnType<typeof createSessions>;
