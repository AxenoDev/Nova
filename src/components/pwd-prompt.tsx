"use client";

import { useState, FormEvent } from "react";
import { Lock } from "lucide-react";
import Image from "next/image";

type Props = {
  shortCode: string;
};

export default function PasswordPrompt({ shortCode }: Props) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!password) {
      setError("Please enter a password");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/links/${shortCode}`, {
        headers: {
          "x-link-password": password,
        },
      });

      const data = await res.json();

      if (res.ok && data.original_url) {
        window.location.href = data.original_url;
      } else {
        setError("Invalid password. Please try again.");
        setLoading(false);
      }
    } catch (err) {
      setError("An error occurred. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black overflow-hidden px-4">
      <div className="absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-1/2 h-150 w-150 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#4F5EFE]/20 blur-[120px]" />
      </div>

      <div className="w-full max-w-md bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl p-8 rounded-3xl border border-black/5 dark:border-white/10">
        <div className="mb-8 flex justify-center">
          <Image src="/logo_text.svg" alt="Nova" width={140} height={32} />
        </div>

        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#4F5EFE]/10 mb-4">
            <Lock className="w-8 h-8 text-[#4F5EFE]" />
          </div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-white mb-2">
            Password Protected
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This link is protected. Please enter the password to continue.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="relative">
            <Lock className="absolute left-3 top-3.5 w-5 h-5 text-zinc-400 dark:text-zinc-300" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className={`h-12 w-full pl-10 rounded-xl border ${
                error
                  ? "border-red-500"
                  : "border-zinc-200 dark:border-zinc-700"
              } bg-white dark:bg-zinc-800 px-4 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#4F5EFE]`}
              autoFocus
            />
            {error && <p className="text-red-500 text-xs mt-1 px-1">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-xl bg-[#4F5EFE] text-white font-medium transition hover:brightness-110 flex items-center justify-center gap-2"
          >
            {loading ? "Verifying..." : "Continue"}
          </button>
        </form>
      </div>
    </div>
  );
}
