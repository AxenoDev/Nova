"use client";

import Image from "next/image";

export default function Loading() {
  return (
    <div className="relative min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-1/2 h-150 w-150 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#4F5EFE]/20 blur-[120px]" />
      </div>

      <div className="flex flex-col items-center gap-6 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl p-10 rounded-3xl border border-black/5 dark:border-white/10">
        <Image src="/logo_text.svg" alt="Nova" width={160} height={40} />

        <div className="w-10 h-10 border-4 border-[#4F5EFE]/30 border-t-[#4F5EFE] rounded-full animate-spin" />

        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Redirecting you at the speed of light…
        </p>
      </div>
    </div>
  );
}
