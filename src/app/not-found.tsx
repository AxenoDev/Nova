"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
    return (
        <div className="relative min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black overflow-hidden">
            <div className="absolute inset-0 -z-10">
                <div className="absolute left-1/2 top-1/2 h-150 w-150 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#4F5EFE]/20 blur-[120px]" />
            </div>

            <div className="w-full max-w-md bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl p-10 rounded-3xl border border-black/5 dark:border-white/10 text-center">
                <Image
                    src="/404.svg"
                    alt="Nova"
                    width={160}
                    height={40}
                    className="mx-auto mb-8"
                />

                <h1 className="text-3xl font-semibold text-zinc-900 dark:text-white">
                    Link not found
                </h1>

                <p className="mt-4 text-zinc-600 dark:text-zinc-400 text-sm">
                    This short link doesn't exist or has been removed.
                </p>

                <Link
                    href="/"
                    className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#4F5EFE] text-white font-medium hover:brightness-110 transition"
                >
                    <ArrowLeft size={18} />
                    Back to Nova
                </Link>
            </div>
        </div>
    );
}
