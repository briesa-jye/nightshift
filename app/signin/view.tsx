"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "@/app/dashboard/platform.css";
import Boot from "@/components/Boot";
import AuthShell from "@/components/AuthShell";
import { OPEN_PREVIEW, signIn } from "@/lib/auth";
import { hasWorkspace, stamp, writeWorkspace, addApprover } from "@/lib/store";
import { sampleWorkspace } from "@/lib/seed";
import { CLOUD, supabase } from "@/lib/supabase";
import { connect } from "@/lib/cloud";
import { setBackend } from "@/lib/store";
import { enterPreview } from "@/lib/preview";

export default function View() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (OPEN_PREVIEW) return router.replace("/dashboard");
    if (!CLOUD) return;
    if (window.location.search.includes("offline")) setError("Could not load your workspace. Check your connection, and that the database has been set up.");
    // Already signed in, or arriving from the confirmation email.
    else connect().then((u) => { if (u) router.replace("/dashboard"); }, () => setError("Signed in, but your workspace could not be loaded. Has the database been set up?"));
  }, [router]);
  const demo = () => { setBackend(null); enterPreview(null); router.push("/dashboard"); };
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (CLOUD) {
      setBusy(true);
      const { error: failed } = await supabase().auth.signInWithPassword({ email: String(f.get("email")).trim(), password: String(f.get("password")) });
      if (failed) { setBusy(false); return setError(failed.message); }
      try { await connect(); router.push("/dashboard"); } catch { setError("Signed in, but your workspace could not be loaded. Has the database been set up?"); }
      return setBusy(false);
    }
    const user = await signIn(String(f.get("email")), String(f.get("password")));
    if (!user) return setError("That email and password don't match an account in this browser.");
    // First sign-in on a browser gets the made-up sample; an existing workspace is kept.
    if (!hasWorkspace()) writeWorkspace(sampleWorkspace("Sample Agency", "WA", user.name, "office", stamp().today));
    else addApprover(user.name);
    router.push("/dashboard");
  };
  // Open preview: hold the switch off here, so it flips as the platform loads.
  if (OPEN_PREVIEW) return <Boot still />;
  return (
    <AuthShell title="Sign in" sub={CLOUD ? "Your workspace is saved to your account." : "Preview workspaces live in the browser they were created in."} alt={<>New here? <Link href="/signup">Create a workspace</Link></>}>
      <form className="auth-form" onSubmit={submit}>
        <label htmlFor="email">Work email</label><input id="email" name="email" type="email" required autoComplete="email" onChange={() => setError("")} />
        <label htmlFor="password">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" onChange={() => setError("")} />
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn btn-dark btn-lg" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        {CLOUD && <button className="btn btn-ghost-dark btn-lg" type="button" onClick={demo}>Open the demo, no login</button>}
      </form>
    </AuthShell>
  );
}
