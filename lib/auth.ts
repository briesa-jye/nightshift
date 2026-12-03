"use client";
import { useEffect, useState } from "react";
import { CLOUD } from "./supabase";
import { hashPassword, localLogin, newSalt, sameEmail } from "./password";

// Preview sign-in: checked in this browser only, with no server. It is not a security boundary.
export type User = { name: string; email: string; id?: string };
type Saved = User & { salt?: string; hash?: string };
const KEY = "nightshift:user";
const SESSION = "nightshift:session";

/** While building: no login needed, the dashboard opens for anyone. Set to false to require sign-in again. */
// With a Supabase project configured there are real accounts, so nothing opens by itself.
export const OPEN_PREVIEW = !CLOUD;
const parse = (key: string): Saved | null => {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null") as Saved | null;
    return v && typeof v === "object" && v.email ? v : null;
  } catch { return null; }
};
export function startSession({ name, email, id }: User) {
  const next = JSON.stringify({ name, email, id });
  if (localStorage.getItem(SESSION) === next) return;
  localStorage.setItem(SESSION, next);
  window.dispatchEvent(new Event("nightshift:auth"));
}
/** Create the account for this browser and sign in. */
export async function register(u: User, password: string) {
  const salt = newSalt();
  localStorage.setItem(KEY, JSON.stringify({ ...u, salt, hash: await hashPassword(password, salt) }));
  startSession(u);
}
/** Sign in with the .env.local login or the account created in this browser. Null if neither matches. */
export async function signIn(email: string, password: string): Promise<User | null> {
  // Next.js only inlines these when each is written out in full.
  const local = localLogin(
    { email: process.env.NEXT_PUBLIC_LOGIN_EMAIL, password: process.env.NEXT_PUBLIC_LOGIN_PASSWORD, name: process.env.NEXT_PUBLIC_LOGIN_NAME },
    email, password,
  );
  if (local) { startSession(local); return local; }
  const u = parse(KEY);
  if (!u?.salt || !u.hash || !sameEmail(u.email, email) || (await hashPassword(password, u.salt)) !== u.hash) return null;
  startSession(u);
  return { name: u.name, email: u.email };
}
export function signOut() {
  localStorage.removeItem(SESSION);
  window.dispatchEvent(new Event("nightshift:auth"));
}
export function forget() {
  localStorage.removeItem(KEY);
  signOut();
}
export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => setUser(parse(SESSION));
    sync();
    setReady(true);
    window.addEventListener("nightshift:auth", sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("nightshift:auth", sync); window.removeEventListener("storage", sync); };
  }, []);
  return { user, ready };
}
