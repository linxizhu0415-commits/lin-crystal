"use client";

import { FormEvent, useState } from "react";
import { Loader2, LockKeyhole } from "lucide-react";

type AdminLoginProps = {
  onLoggedIn: () => void;
};

export function AdminLogin({ onLoggedIn }: AdminLoginProps) {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) throw new Error(data.error || "Login failed.");

      setPassword("");
      onLoggedIn();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-soft">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-pine text-white">
          <LockKeyhole size={18} />
        </span>
        <div>
          <h1 className="text-xl font-semibold text-ink">Admin login</h1>
          <p className="text-sm text-slate-500">Enter the admin password to continue.</p>
        </div>
      </div>

      <form className="space-y-3" onSubmit={submit}>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Password</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="focus-ring mt-1 w-full rounded-lg border border-slate-200 px-3 py-3"
            placeholder="Admin password"
            required
          />
        </label>

        {error ? <p className="text-sm text-blush">{error}</p> : null}

        <button
          type="submit"
          disabled={loading}
          className="focus-ring inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2 font-semibold text-white disabled:opacity-60"
        >
          {loading ? <Loader2 className="animate-spin" size={18} /> : null}
          Login
        </button>
      </form>
    </div>
  );
}
