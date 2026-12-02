"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { savedUser, signIn } from "@/lib/auth";
import { hasWorkspace } from "@/lib/store";

export default function View() {
  const router = useRouter();
  const [error, setError] = useState("");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email")).trim().toLowerCase();
    const u = savedUser();
    if (!u || !hasWorkspace() || u.email.toLowerCase() !== email) return setError("No workspace for that email in this browser. Create one first.");
    signIn(u);
    router.push("/dashboard");
  };
  return (
    <AuthShell title="Sign in" sub="Preview workspaces live in the browser they were created in." alt={<>New here? <Link href="/signup">Create a workspace</Link></>}>
      <form className="auth-form" onSubmit={submit}>
        <label htmlFor="email">Work email</label><input id="email" name="email" type="email" required autoComplete="email" onChange={() => setError("")} />
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn btn-dark btn-lg" type="submit">Sign in</button>
      </form>
    </AuthShell>
  );
}
