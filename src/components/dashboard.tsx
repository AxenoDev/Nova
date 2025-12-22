"use client";

import { useEffect, useMemo, useState } from "react";
import { X, Link2, MousePointerClick, ExternalLink } from "lucide-react";

interface DashboardModalProps {
  onClose: () => void;
}

interface UserLink {
  id: number;
  original_url: string;
  short_code: string;
  custom: boolean;
  clicks: number;
  created_at: string;
}

export default function DashboardModal({ onClose }: DashboardModalProps) {
  const [links, setLinks] = useState<UserLink[]>([]);
  const [loading, setLoading] = useState(true);

  const baseUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    return window.location.origin;
  }, []);

  useEffect(() => {
    const fetchLinks = async () => {
      try {
        const response = await fetch("/api/dashboard/links");
        const data = await response.json();

        if (response.ok) {
          setLinks(data.links);
        } else {
          console.error("Error fetching links:", data.error);
        }
      } catch (error) {
        console.error("Error fetching links:", error);
      }
    };
    fetchLinks().finally(() => setLoading(false));
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center px-2 sm:px-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-md"
        onClick={onClose}
      />

      <div className="relative w-full sm:max-w-2xl lg:max-w-4xl max-h-[95vh] sm:max-h-[90vh] bg-white dark:bg-zinc-900 rounded-t-3xl sm:rounded-3xl border border-zinc-200/50 dark:border-zinc-700/50 shadow-2xl z-10 flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-zinc-200 dark:border-zinc-700">
          <h2 className="text-lg sm:text-2xl font-bold flex items-center gap-3">
            <Link2 className="text-[#4F5EFE]" />
            Your links
          </h2>

          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 transition"
          >
            <X />
          </button>
        </div>

        <div className="relative flex-1 overflow-y-auto px-3 sm:px-0">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="w-6 h-6 border-2 border-[#4F5EFE]/30 border-t-[#4F5EFE] rounded-full animate-spin" />
            </div>
          ) : links.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-zinc-500 gap-2">
              <Link2 size={32} />
              <p className="text-sm sm:text-base">
                You haven't created any links yet.
              </p>
            </div>
          ) : (
            <div className="space-y-3 p-2 sm:p-6">
              {links.map((link) => (
                <div
                  key={link.id}
                  className="group flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/40 hover:shadow-md transition"
                >
                  <div className="flex flex-col gap-1 overflow-hidden">
                    <span className="font-semibold truncate text-sm sm:text-base">
                      {baseUrl}/{link.short_code}
                    </span>
                    <span className="text-xs sm:text-sm text-zinc-500 truncate">
                      {link.original_url}
                    </span>
                    <span className="text-xs text-zinc-400">
                      Created {new Date(link.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-[#4F5EFE]/15 text-[#4F5EFE] text-xs sm:text-sm font-medium">
                      <MousePointerClick size={14} />
                      {link.clicks}
                    </div>

                    <a
                      href={`${baseUrl}/${link.short_code}`}
                      target="_blank"
                      className="
                    opacity-100 sm:opacity-0
                    sm:group-hover:opacity-100
                    transition
                    p-2
                    rounded-lg
                    hover:bg-zinc-200 dark:hover:bg-zinc-700
                  "
                    >
                      <ExternalLink size={16} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="sticky bottom-0 h-10 w-full bg-linear-to-t from-white via-white/80 to-transparent dark:from-zinc-900 dark:via-zinc-900/80 pointer-events-none rounded-b-3xl" />
        </div>
      </div>
    </div>
  );
}
