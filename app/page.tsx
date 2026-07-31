"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { setToken } from "@/lib/auth";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!res.ok) {
        const text = await res.text();
        setError(text || "Invalid password");
        return;
      }

      const data = await res.json();
      setToken(data.token);
      router.push("/dashboard");
    } catch {
      setError("Connection error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-3xl font-bold text-center mb-2">yt-dlp GUI</h1>
        <p className="text-muted text-center text-sm mb-8">Enter password to continue</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoFocus
            className="w-full rounded-xl bg-surface-2 px-4 py-3 text-foreground outline-none ring-1 ring-inset ring-border transition focus:ring-accent"
          />

          {error && <p className="text-accent text-sm text-center">{error}</p>}

          <button
            type="submit"
            disabled={loading || !password}
            className="rounded-xl bg-accent px-6 py-3 font-semibold text-white transition hover:bg-accent-strong disabled:opacity-50"
          >
            {loading ? "Verifying..." : "Enter"}
          </button>
        </form>
      </div>
    </main>
  );
}
