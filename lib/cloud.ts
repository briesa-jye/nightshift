"use client";
import { createSync, type Status } from "./sync";
import { supabase } from "./supabase";
import { emptyWorkspace, sampleWorkspace } from "./seed";
import { cacheFor, setBackend, stamp, writeWorkspace } from "./store";
import { signOut as endSession, startSession, type User } from "./auth";
import type { Workspace } from "./types";

let status: Status = "saved";
let sync: ReturnType<typeof createSync<Workspace>> | null = null;
let connected: string | null = null;

export const cloudStatus = () => status;
const report = (s: Status) => {
  status = s;
  window.dispatchEvent(new Event("nightshift:cloud"));
};

const table = () => supabase().from("workspaces");
const remoteFor = (userId: string) => ({
  async load() {
    const { data, error } = await table().select("data, version").eq("user_id", userId).maybeSingle();
    if (error) throw new Error(error.message);
    return data as { data: Workspace; version: number } | null;
  },
  async save(workspace: Workspace, version: number | null) {
    if (version === null) {
      const { error } = await table().insert({ user_id: userId, data: workspace, version: 1 });
      if (error?.code === "23505") return null; // someone else created it first
      if (error) throw new Error(error.message);
      return 1;
    }
    const { data, error } = await table().update({ data: workspace, version: version + 1 }).eq("user_id", userId).eq("version", version).select("version");
    if (error) throw new Error(error.message);
    return data?.length ? version + 1 : null;
  },
});

let connecting: Promise<User | null> | null = null;
/** Load this account's workspace, creating it on first sign-in from what was chosen at sign-up. */
export const connect = () => (connecting ??= open().finally(() => (connecting = null)));

async function open(): Promise<User | null> {
  const { data } = await supabase().auth.getSession();
  const account = data.session?.user;
  if (!account) return null;
  const meta = account.user_metadata as { name?: string; agency?: string; state?: string; plan?: "close" | "office"; sample?: boolean };
  const user: User = { name: meta.name || account.email!.split("@")[0], email: account.email!, id: account.id };
  if (connected !== account.id) {
    const cache = cacheFor(account.id);
    sync = createSync(remoteFor(account.id), cache, (s) => {
      report(s);
      if (s === "replaced") window.dispatchEvent(new Event("nightshift:store"));
    });
    setBackend(account.id, (w) => void sync?.changed(w));
    try {
      await sync.start();
    } catch (e) {
      // Offline with a cached copy is workable. Without one there is nothing safe to show.
      if (!cache.read().data) { setBackend(null); throw e; }
      report("offline");
    }
    connected = account.id;
    startSession(user);
    window.dispatchEvent(new Event("nightshift:store"));
    if (!cache.read().data) {
      const agency = meta.agency || "My agency", state = meta.state || "WA", plan = meta.plan || "office";
      writeWorkspace(meta.sample === false ? emptyWorkspace(agency, state, user.name, plan) : sampleWorkspace(agency, state, user.name, plan, stamp().today));
    }
  }
  startSession(user);
  return user;
}

export const retrySave = () => void sync?.retry();

export async function disconnect() {
  const id = connected;
  connected = null;
  sync = null;
  if (id) cacheFor(id).write(null, null, false); // leave nothing of the account behind in this browser
  setBackend(null);
  endSession();
  await supabase().auth.signOut();
}

/** Delete the saved workspace, then sign out. */
export async function deleteWorkspace() {
  if (!connected) return;
  const { error } = await table().delete().eq("user_id", connected);
  if (error) throw new Error(error.message);
  await disconnect();
}
