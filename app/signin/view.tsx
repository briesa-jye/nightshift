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

export default function View() {
  const router = useRouter();
  const [error, setError] = useState("");
  useEffect(() => { if (OPEN_PREVIEW) router.replace("/dashboard"); }, [router]);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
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
    <AuthShell title="Sign in" sub="Preview workspaces live in the browser they were created in." alt={<>New here? <Link href="/signup">Create a workspace</Link></>}>
      <form className="auth-form" onSubmit={submit}>
        <label htmlFor="email">Work email</label><input id="email" name="email" type="email" required autoComplete="email" onChange={() => setError("")} />
        <label htmlFor="password">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" onChange={() => setError("")} />
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn btn-dark btn-lg" type="submit">Sign in</button>
      </form>
    </AuthShell>
  );
}
