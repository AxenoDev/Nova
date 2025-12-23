"use client";

import {
  Copy,
  ExternalLink,
  LinkIcon,
  SquareArrowOutUpRight,
  LayoutDashboard,
} from "lucide-react";
import Image from "next/image";
import LinkNext from "next/link";
import { FormEvent, useState, useEffect, useRef } from "react";
import ThemeToggle from "../components/theme-toggle";
import AuthModal from "@/components/auth";
import { getGravatarUrl, isBlockedDomain } from "@/lib/utils";
import DashboardModal from "@/components/dashboard";

export default function Home() {
  const [url, setUrl] = useState("");
  const [customLink, setCustomLink] = useState("");
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shortenedUrl, setShortenedUrl] = useState("");
  const [urlError, setUrlError] = useState("");
  const [customLinkError, setCustomLinkError] = useState("");
  const prefixRef = useRef<HTMLSpanElement | null>(null);
  const [prefixPadding, setPrefixPadding] = useState<number>(0);

  const [user, setUser] = useState<any>(null);
  const [showAuth, setShowAuth] = useState(false);

  const [openDashboard, setOpenDashboard] = useState(false);

  function getCurrentUrl() {
    if (typeof window !== "undefined") {
      return window.location.href;
    }
    return "";
  }

  const baseUrl = getCurrentUrl().replace(/\/$/, "");

  useEffect(() => {
    const el = prefixRef.current;
    if (!el) return;

    const compute = () => {
      const rect = el.getBoundingClientRect();
      const TOTAL_LEFT_OFFSET = 16;
      setPrefixPadding(Math.ceil(rect.width + TOTAL_LEFT_OFFSET));
    };

    compute();

    const ro = new ResizeObserver(() => compute());
    ro.observe(el);
    window.addEventListener("resize", compute);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", compute);
    };
  }, [baseUrl]);

  useEffect(() => {
    const refreshUser = async () => {
      try {
        const response = await fetch("/api/auth/me");
        const data = await response.json();

        if (data.user) {
          setUser(data.user);
          setIsPremium(data.user.is_premium);
        } else {
          setUser(null);
          setIsPremium(false);
        }
      } catch (error) {
        console.error("Error fetching user:", error);
        setUser(null);
        setIsPremium(false);
      }
    };

    refreshUser();

    const interval = setInterval(refreshUser, 60000);

    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      setIsPremium(false);
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    setLoading(true);
    setUrlError("");
    setCustomLinkError("");
    setShortenedUrl("");

    if (!url.trim()) {
      setUrlError("Please enter a valid URL.");
      setLoading(false);
      return;
    }
    if (url.length < 5) {
      setUrlError("URL is too short.");
      setLoading(false);
      return;
    }
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      setUrlError("URL must start with http:// or https://");
      setLoading(false);
      return;
    }

    if (url.includes(baseUrl.replace("https://", "").replace("http://", ""))) {
      setUrlError("You cannot shorten a link from this domain.");
      setLoading(false);
      return;
    }

    const urlRegex =
      /^(https?:\/\/)?([\w-]+(\.[\w-]+)+)(:[0-9]{1,5})?(\/\S*)?$/;
    if (!urlRegex.test(url)) {
      setUrlError("Please enter a valid URL.");
      setLoading(false);
      return;
    }

    if (await isBlockedDomain(url)) {
      setUrlError("The provided URL is from a blocked domain.");
      setLoading(false);
      return;
    }

    if (customLink && !/^[a-zA-Z0-9-_]+$/.test(customLink)) {
      setCustomLinkError(
        "Custom link can only contain letters, numbers, hyphens, and underscores."
      );
      setLoading(false);
      return;
    }

    if (customLink && customLink.length < 3) {
      setCustomLinkError("Custom link must be at least 3 characters long.");
      setLoading(false);
      return;
    }

    if (customLink && customLink.length > 30) {
      setCustomLinkError("Custom link cannot exceed 30 characters.");
      setLoading(false);
      return;
    }

    if (!isPremium && customLink) {
      setCustomLinkError(
        "Custom links are available for Premium members only."
      );
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/links", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url, customLink }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (customLink) {
          setCustomLinkError(data.error);
        } else {
          setUrlError(data.error);
        }
      } else {
        setShortenedUrl(`${baseUrl}/${data.short_code}`);
      }
    } catch (error) {
      setUrlError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (shortenedUrl) navigator.clipboard.writeText(shortenedUrl);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black overflow-hidden px-4 py-8 sm:px-6 lg:px-8">
      {showAuth && (
        <AuthModal
          onLogin={async () => {
            setShowAuth(false);
            try {
              const response = await fetch("/api/auth/me");
              const data = await response.json();
              if (data.user) {
                setUser(data.user);
                setIsPremium(data.user.is_premium);
              } else {
                setUser(null);
                setIsPremium(false);
              }
            } catch (error) {
              console.error("Error refreshing user after login:", error);
              setUser(null);
              setIsPremium(false);
            }
          }}
          onClose={() => setShowAuth(false)}
        />
      )}

      {openDashboard && (
        <DashboardModal onClose={() => setOpenDashboard(false)} />
      )}

      <div className="absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-1/2 h-75 w-75 sm:h-100 sm:w-100 lg:h-150 lg:w-150 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#4F5EFE]/20 blur-[120px]" />
      </div>

      <div className="absolute top-3 sm:top-4 right-3 sm:right-4 left-3 sm:left-auto flex items-center justify-between sm:justify-end gap-2 sm:gap-3 z-50">
        <ThemeToggle />
        {user ? (
          <div className="flex items-center gap-2 sm:gap-3 rounded-full bg-white/70 dark:bg-zinc-900/70 backdrop-blur-xl border border-black/5 dark:border-white/10 px-2 sm:px-4 py-1.5 sm:py-2 shadow-sm max-w-[calc(100vw-100px)] sm:max-w-none">
            <div className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-[#4F5EFE]/15 text-[#4F5EFE] font-semibold text-sm shrink-0">
              <Image
                src={getGravatarUrl(user.email, 36)}
                alt="User Avatar"
                width={36}
                height={36}
                className="rounded-full"
              />
            </div>

            <div className="flex flex-col leading-tight min-w-0">
              <span className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-white truncate max-w-25 sm:max-w-35">
                {user.username}
              </span>
              <span
                className={`text-[10px] sm:text-[11px] font-medium ${
                  isPremium
                    ? "text-[#FFC923]"
                    : "text-zinc-500 dark:text-zinc-400"
                }`}
              >
                {isPremium ? (
                  <div className="flex items-center gap-1">
                    <svg
                      width="10"
                      className="sm:w-3"
                      viewBox="0 0 800 518"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M421.565 5.16027C431.503 10.2027 439.339 18.5928 443.589 28.8706L532.899 244.828L716.337 21.3116C732.67 1.40996 762.298 -1.68893 782.514 14.3899C793.572 23.1849 800 36.43 800 50.425V448.158C800 486.536 768.396 517.647 729.412 517.647H70.5882C31.6035 517.647 0 486.536 0 448.158V50.4142C0 24.829 21.0689 4.08821 47.0588 4.08821C61.2736 4.08821 74.7255 10.4136 83.6598 21.2976L267.147 244.827L356.417 28.8767C365.746 6.30709 391.095 -5.10167 414.284 2.1936L417.742 3.42903L421.565 5.16027Z"
                        fill="url(#paint0_linear_860_1994)"
                      />
                      <defs>
                        <linearGradient
                          id="paint0_linear_860_1994"
                          x1="40000"
                          y1="0"
                          x2="40000"
                          y2="51764.7"
                          gradientUnits="userSpaceOnUse"
                        >
                          <stop stopColor="#FFC923" />
                          <stop offset="1" stopColor="#FFAD41" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <span className="hidden sm:inline">Premium member</span>
                    <span className="sm:hidden">Premium</span>
                  </div>
                ) : (
                  <span className="hidden sm:inline">Free account</span>
                )}
              </span>
            </div>

            <div className="h-4 sm:h-6 w-px bg-zinc-200 dark:bg-zinc-700 mx-0.5 sm:mx-1 shrink-0" />

            <button
              onClick={() => setOpenDashboard(true)}
              className="text-[10px] sm:text-xs text-zinc-700 dark:text-zinc-300 hover:text-[#4F5EFE] dark:hover:text-[#4F5EFE] transition font-medium cursor-pointer shrink-0 flex items-center gap-1"
            >
              <LayoutDashboard size={12} className="sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>

            <div className="h-4 sm:h-6 w-px bg-zinc-200 dark:bg-zinc-700 mx-0.5 sm:mx-1 shrink-0" />

            <button
              onClick={handleLogout}
              className="text-[10px] sm:text-xs text-zinc-500 hover:text-red-500 transition font-medium cursor-pointer shrink-0"
            >
              Logout
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowAuth(true)}
            className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#4F5EFE] text-white text-xs sm:text-sm font-medium hover:brightness-110 transition whitespace-nowrap"
          >
            <span className="hidden sm:inline">Login / Register</span>
            <span className="sm:hidden">Login</span>
          </button>
        )}
      </div>

      <main className="w-full max-w-xl rounded-2xl sm:rounded-3xl bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl p-6 sm:p-8 lg:p-10 border border-black/5 dark:border-white/10">
        <div className="mb-8 sm:mb-10 flex justify-center">
          <Image
            src="/logo_text.svg"
            alt="Nova"
            width={140}
            height={32}
            className="sm:w-45 sm:h-10"
            priority
          />
        </div>

        <div className="mb-8 sm:mb-10 text-center">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Shorten your links.
            <br />
            <span className="text-[#4F5EFE]">At the speed of light.</span>
          </h1>
          <p className="mt-3 sm:mt-4 text-sm sm:text-base text-zinc-600 dark:text-zinc-400 px-2 sm:px-0">
            Nova turns long, messy URLs into clean and shareable links in
            seconds.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 relative">
          <div className="relative flex flex-col">
            <div className="relative flex items-center">
              <LinkIcon className="absolute left-3 w-4 h-4 sm:w-5 sm:h-5 text-zinc-400 dark:text-zinc-300" />
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste your long link here..."
                className={`h-11 sm:h-12 w-full pl-9 sm:pl-10 rounded-xl border ${
                  urlError
                    ? "border-red-500"
                    : "border-zinc-200 dark:border-zinc-700"
                } bg-white dark:bg-zinc-800 px-4 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#4F5EFE]`}
              />
            </div>
            {urlError && (
              <p className="text-red-500 text-xs mt-1 px-1">{urlError}</p>
            )}
          </div>

          <div className="relative flex flex-col">
            <div className="relative flex items-center">
              <span
                ref={prefixRef}
                className="absolute left-3 sm:left-4 text-xs sm:text-sm text-zinc-400 dark:text-zinc-300 select-none truncate max-w-[40%]"
              >
                {baseUrl
                  .replace("www.", "")
                  .replace("https://", "")
                  .replace("http://", "")}
                /
              </span>
              <input
                type="text"
                placeholder="my-custom-link"
                value={customLink}
                onChange={(e) => setCustomLink(e.target.value)}
                disabled={!isPremium}
                className={`h-11 sm:h-12 w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-4 text-sm sm:text-md text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#4F5EFE] ${
                  !isPremium ? "cursor-not-allowed" : ""
                }`}
                style={{ paddingLeft: `${prefixPadding}px` }}
              />
              {!isPremium && (
                <div className="absolute inset-0.5 flex items-center justify-center gap-2 bg-white/60 dark:bg-black/60 backdrop-blur-sm rounded-xl opacity-0 hover:opacity-100 transition-opacity cursor-not-allowed px-2 sm:px-4">
                  <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 font-semibold">
                    <svg
                      width="16"
                      className="sm:w-5 shrink-0"
                      viewBox="0 0 800 518"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M421.565 5.16027C431.503 10.2027 439.339 18.5928 443.589 28.8706L532.899 244.828L716.337 21.3116C732.67 1.40996 762.298 -1.68893 782.514 14.3899C793.572 23.1849 800 36.43 800 50.425V448.158C800 486.536 768.396 517.647 729.412 517.647H70.5882C31.6035 517.647 0 486.536 0 448.158V50.4142C0 24.829 21.0689 4.08821 47.0588 4.08821C61.2736 4.08821 74.7255 10.4136 83.6598 21.2976L267.147 244.827L356.417 28.8767C365.746 6.30709 391.095 -5.10167 414.284 2.1936L417.742 3.42903L421.565 5.16027Z"
                        fill="url(#paint0_linear_860_1994)"
                      />
                      <defs>
                        <linearGradient
                          id="paint0_linear_860_1994"
                          x1="40000"
                          y1="0"
                          x2="40000"
                          y2="51764.7"
                          gradientUnits="userSpaceOnUse"
                        >
                          <stop stopColor="#FFC923" />
                          <stop offset="1" stopColor="#FFAD41" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <span className="hidden sm:inline">Premium only</span>
                    <span className="sm:hidden">Premium</span>
                  </div>
                  <button
                    type="button"
                    className="cursor-pointer flex gap-1 sm:gap-2 bg-[#4F5EFE] text-white px-2 sm:px-3 py-1 rounded-lg text-[10px] sm:text-xs font-medium hover:brightness-120 transition whitespace-nowrap"
                  >
                    <span className="hidden sm:inline">Get Premium</span>
                    <span className="sm:hidden">Get</span>
                    <SquareArrowOutUpRight
                      size={14}
                      className="sm:w-4 sm:h-4"
                    />
                  </button>
                </div>
              )}
            </div>
            {customLinkError && (
              <p className="text-red-500 text-xs mt-1 px-1">
                {customLinkError}
              </p>
            )}
          </div>

          <button
            disabled={loading}
            className="cursor-pointer h-11 sm:h-12 w-full rounded-xl bg-[#4F5EFE] text-white font-medium transition hover:brightness-110 flex items-center justify-center gap-2 text-sm sm:text-base"
          >
            {loading ? "Shortening..." : "Shorten Link"}
          </button>
        </form>

        <div className="mt-6 sm:mt-8 p-4 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 min-h-15 flex flex-col items-center justify-center gap-3">
          {shortenedUrl ? (
            <div className="flex flex-col items-center gap-3 w-full animate-in fade-in slide-in-from-bottom-2">
              <span className="font-medium text-[#4F5EFE] break-all text-center text-sm sm:text-base px-2">
                {shortenedUrl}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={copyToClipboard}
                  className="p-2 rounded-lg bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-600 transition"
                >
                  <Copy size={16} className="sm:w-4.5 sm:h-4.5" />
                </button>
                <a
                  href={shortenedUrl}
                  target="_blank"
                  className="p-2 rounded-lg bg-[#4F5EFE] text-white hover:brightness-110 transition"
                >
                  <ExternalLink size={16} className="sm:w-4.5 sm:h-4.5" />
                </a>
              </div>
            </div>
          ) : (
            <>
              <p className="text-xs sm:text-sm text-zinc-500 flex items-center gap-2">
                <LinkIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                Paste a link to shorten it.
              </p>
            </>
          )}
        </div>

        <div className="mt-8 sm:mt-10 text-center text-[10px] sm:text-xs text-zinc-400 px-2">
          &copy; {new Date().getFullYear()} Nova - Libnaus Studio - Developed by{" "}
          <LinkNext
            href="https://bento.me/axeno"
            className="underline hover:text-zinc-600 dark:hover:text-zinc-300"
            target="_blank"
          >
            Axeno
          </LinkNext>
        </div>
      </main>
    </div>
  );
}
