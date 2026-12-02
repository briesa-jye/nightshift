"use client";
import { useEffect, useState } from "react";

// Preview sign-in: it only remembers who is using this browser. There are no passwords and no server.
export type User = { name: string; email: string };
const KEY = "nightshift:user";
const SESSION = "nightshift:session";

export function savedUser(): User | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "null") as User | null; } catch { return null; }
}
export function signIn(u: User) {
  localStorage.setItem(KEY, JSON.stringify(u));
  localStorage.setItem(SESSION, "1");
  window.dispatchEvent(new Event("nightshift:auth"));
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
    const sync = () => setUser(localStorage.getItem(SESSION) ? savedUser() : null);
    sync();
    setReady(true);
    window.addEventListener("nightshift:auth", sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("nightshift:auth", sync); window.removeEventListener("storage", sync); };
  }, []);
  return { user, ready };
}
