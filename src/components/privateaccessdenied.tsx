"use client";

import { Lock, Mail } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";

type Props = {
  requiresAuth: boolean;
};

export default function PrivateAccessDenied({ requiresAuth }: Props) {
  const router = useRouter();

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
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-500/10 mb-4">
            <Lock className="w-8 h-8 text-red-500" />
          </div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-white mb-2">
            {requiresAuth ? "Authentication Required" : "Access Denied"}
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {requiresAuth
              ? "This is a private link. Please log in to access it."
              : "This link is private and you don't have permission to access it. Contact the link owner to request access."}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {requiresAuth ? (
            <button
              onClick={() => router.push("/")}
              className="h-12 w-full rounded-xl bg-[#4F5EFE] text-white font-medium transition hover:brightness-110 flex items-center justify-center gap-2"
            >
              Go to Login
            </button>
          ) : (
            <div className="p-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#4F5EFE] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-zinc-900 dark:text-white mb-1">
                    Need access?
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    Ask the link owner to share this link with your email
                    address.
                  </p>
                </div>
              </div>
            </div>
          )}

          <button
            onClick={() => router.push("/")}
            className="h-12 w-full rounded-xl bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-white font-medium transition hover:bg-zinc-300 dark:hover:bg-zinc-600"
          >
            Go to Homepage
          </button>
        </div>
      </div>
    </div>
  );
}
