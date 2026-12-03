"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Workspace } from "./types";
import { upgrade } from "./upgrade";

const EVT = "nightshift:store";
const KEY = "nightshift:ws";

// The demo lives under KEY. A signed-in account has its own cached copy, so the two never mix.
const BACKEND = "nightshift:account";
let push: ((w: Workspace) => void) | null = null;
const keyFor = (id: string | null) => (id ? `${KEY}:${id}` : KEY);
const currentKey = () => keyFor(localStorage.getItem(BACKEND));
export function setBackend(id: string | null, onWrite?: (w: Workspace) => void) {
  if (id) localStorage.setItem(BACKEND, id);
  else localStorage.removeItem(BACKEND);
  push = onWrite ?? null;
  window.dispatchEvent(new Event(EVT));
}
/** The cached copy for an account, with what we know about the saved version. */
export const cacheFor = (id: string) => ({
  read() {
    const meta = JSON.parse(localStorage.getItem(`${keyFor(id)}:meta`) ?? "null") as { version: number | null; dirty: boolean } | null;
    return { data: JSON.parse(localStorage.getItem(keyFor(id)) ?? "null") as Workspace | null, version: meta?.version ?? null, dirty: meta?.dirty ?? false };
  },
  write(data: Workspace | null, version: number | null, dirty: boolean) {
    if (data) localStorage.setItem(keyFor(id), JSON.stringify(data));
    else localStorage.removeItem(keyFor(id));
    localStorage.setItem(`${keyFor(id)}:meta`, JSON.stringify({ version, dirty }));
  },
});

const read = (): Workspace | null => {
  try {
    const w = JSON.parse(localStorage.getItem(currentKey()) ?? "null") as Workspace | null;
    return w?.v === 1 ? upgrade(w) : null;
  } catch {
    return null;
  }
};

export function writeWorkspace(w: Workspace | null) {
  if (w) localStorage.setItem(currentKey(), JSON.stringify(w));
  else localStorage.removeItem(currentKey());
  if (w) push?.(w);
  window.dispatchEvent(new Event(EVT));
}
export const hasWorkspace = () => read() !== null;
export function addApprover(name: string) {
  const w = read();
  if (w && !w.agency.approvers.includes(name)) writeWorkspace({ ...w, agency: { ...w.agency, approvers: [...w.agency.approvers, name] } });
}

/** The whole workspace, kept in this browser. `update` always starts from what is saved, so two tabs cannot undo each other. */
export function useWorkspace() {
  const [ws, setWs] = useState<Workspace | null>(null);
  const [ready, setReady] = useState(false);
  const latest = useRef<Workspace | null>(null);
  useEffect(() => {
    const load = () => { latest.current = read(); setWs(latest.current); };
    load();
    setReady(true);
    window.addEventListener(EVT, load);
    window.addEventListener("storage", load);
    return () => { window.removeEventListener(EVT, load); window.removeEventListener("storage", load); };
  }, []);
  const update = useCallback((fn: (w: Workspace) => Workspace) => {
    const current = read() ?? latest.current;
    if (!current) return;
    writeWorkspace(fn(current));
  }, []);
  return { ws, ready, update };
}

const local = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
};
export const stamp = () => ({ today: local(), now: new Date().toISOString() });

export function download(name: string, text: string, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
