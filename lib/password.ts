// Pure password helpers. In a browser-only preview this keeps plain passwords out of storage; it does not protect the data.
export type Account = { name: string; email: string };

const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
export const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
export const hashPassword = async (password: string, salt: string) =>
  hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${password}`)));
export const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The one login set up on this machine through .env.local. Null unless both values are set and both match. */
export function localLogin(env: { email?: string; password?: string; name?: string }, email: string, password: string): Account | null {
  if (!env.email || !env.password || !sameEmail(env.email, email) || password !== env.password) return null;
  return { name: env.name || env.email.split("@")[0], email: env.email };
}
