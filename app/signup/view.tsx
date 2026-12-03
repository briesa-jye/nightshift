"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { register } from "@/lib/auth";
import { hasWorkspace, stamp, writeWorkspace } from "@/lib/store";
import { emptyWorkspace, sampleWorkspace } from "@/lib/seed";
import { CLOUD, supabase } from "@/lib/supabase";
import { connect } from "@/lib/cloud";
import type { Plan } from "@/lib/types";

export default function View() {
  const router = useRouter();
  const [existing, setExisting] = useState(false);
  useEffect(() => setExisting(!CLOUD && hasWorkspace()), []);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const name = get("name"), agency = get("agency");
    if (!name || !agency) return;
    if (CLOUD) {
      setBusy(true);
      setMessage("");
      const { data, error } = await supabase().auth.signUp({
        email: get("email"), password: String(f.get("password")),
        options: { emailRedirectTo: `${window.location.origin}/signin`, data: { name, agency, state: get("state"), plan: get("plan"), sample: get("data") === "sample" } },
      });
      if (error) setMessage(error.message);
      else if (!data.session) setMessage("Check your email and open the confirmation link, then sign in.");
      else { try { await connect(); router.push("/dashboard"); } catch { setMessage("Account created, but your workspace could not be saved. Has the database been set up?"); } }
      return setBusy(false);
    }
    if (existing && !window.confirm("This replaces the workspace already saved in this browser. Continue?")) return;
    const plan = get("plan") as Plan;
    writeWorkspace(get("data") === "sample" ? sampleWorkspace(agency, get("state"), name, plan, stamp().today) : emptyWorkspace(agency, get("state"), name, plan));
    await register({ name, email: get("email") }, String(f.get("password")));
    router.push("/dashboard");
  };
  return (
    <AuthShell title="Create your workspace" sub={CLOUD ? "Takes under a minute. We will email you a confirmation link." : "Takes under a minute. Your account stays in this browser."} alt={<>Already set up here? <Link href="/signin">Sign in</Link></>}>
      <form className="auth-form" onSubmit={submit}>
        <label htmlFor="name">Your name</label><input id="name" name="name" required autoComplete="name" />
        <label htmlFor="email">Work email</label><input id="email" name="email" type="email" required autoComplete="email" />
        <label htmlFor="password">Password, 8 characters or more</label><input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
        <label htmlFor="agency">Agency name</label><input id="agency" name="agency" required autoComplete="organization" />
        <label htmlFor="state">State or territory</label>
        <select id="state" name="state" defaultValue="WA">{["ACT", "NSW", "NT", "QLD", "SA", "TAS", "VIC", "WA"].map((s) => <option key={s}>{s}</option>)}</select>
        <label htmlFor="plan">Plan</label>
        <select id="plan" name="plan" defaultValue="office"><option value="office">Back office, A$11 per property</option><option value="close">Close, A$6 per property</option></select>
        <label htmlFor="data">Start with</label>
        <select id="data" name="data" defaultValue="sample"><option value="sample">A made-up sample rent roll (recommended)</option><option value="empty">An empty workspace</option></select>
        {message && <p className="err" role="alert">{message}</p>}
        <button className="btn btn-dark btn-lg" type="submit" disabled={busy}>{busy ? "Creating…" : "Open my workspace"}</button>
      </form>
    </AuthShell>
  );
}
