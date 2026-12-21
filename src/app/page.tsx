"use client";

import {
    Copy,
    ExternalLink,
    LinkIcon,
    SquareArrowOutUpRight,
    LayoutDashboard,
    Lock,
    Mail,
} from "lucide-react";
import Image from "next/image";
import LinkNext from "next/link";
import { useTheme } from "next-themes";
import Grainient from "@/components/bits/Grainient";
import ShinyText from "@/components/bits/ShinyText";
import SpotlightCard from "@/components/bits/SpotlightCard";
import StarBorder from "@/components/bits/StarBorder";
import ClickSpark from "@/components/bits/ClickSpark";
import { FormEvent, useState, useEffect, useRef } from "react";
import ThemeToggle from "../components/theme-toggle";
import AuthModal from "@/components/auth";
import { getGravatarUrl, isBlockedDomain } from "@/lib/utils";
import DashboardModal from "@/components/dashboard";
import EmailInput from "@/components/emails-input";
import { User } from "@/types";
import { CrownSVG } from "@/components/crown-svg";
import LegalModal from "@/components/legal-modal";

type EmailTag = {
    email: string;
    id: string;
};

type ProtectionType = "none" | "password" | "private";

const URL_REGEX = /^(https?:\/\/)?([\w-]+(\.[\w-]+)+)(:[0-9]{1,5})?(\/\S*)?$/;

export default function Home() {
    const { resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    const theme = mounted && resolvedTheme === "light" ? "light" : "dark";

    const baseUrl =
        mounted
            ? window.location.origin.replace(/\/$/, "")
            : "";

    const [url, setUrl] = useState("");
    const [customLink, setCustomLink] = useState("");
    const [password, setPassword] = useState("");
    const [sharedEmails, setSharedEmails] = useState<EmailTag[]>([]);
    const [protectionType, setProtectionType] = useState<ProtectionType>("none");

    const [shortenedUrl, setShortenedUrl] = useState("");
    const [loading, setLoading] = useState(false);

    const [urlError, setUrlError] = useState("");
    const [customLinkError, setCustomLinkError] = useState("");
    const [passwordError, setPasswordError] = useState("");

    const [user, setUser] = useState<User | null>(null);
    const [showAuth, setShowAuth] = useState(false);
    const [openDashboard, setOpenDashboard] = useState(false);

    const prefixRef = useRef<HTMLSpanElement>(null);
    const [prefixPadding, setPrefixPadding] = useState(0);

    const [legalModal, setLegalModal] = useState<
        "cgu" | "privacy" | "legal" | null
    >(null);

    useEffect(() => {
        const el = prefixRef.current;
        if (!el) return;

        const update = () => {
            setPrefixPadding(Math.ceil(el.getBoundingClientRect().width + 16));
        };

        update();
        const ro = new ResizeObserver(update);

        ro.observe(el);
        window.addEventListener("resize", update);

        return () => {
            ro.disconnect();
            window.removeEventListener("resize", update);
        };
    }, [baseUrl]);

    const fetchUser = async () => {
        try {
            const res = await fetch("/api/auth/me");
            const data = await res.json();
            setUser(data.user ?? null);
        } catch {
            setUser(null);
        }
    };

    useEffect(() => {
        fetchUser();
        const interval = setInterval(fetchUser, 60_000);
        return () => clearInterval(interval);
    }, []);

    const handleLogout = async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        setUser(null);
    };

    const resetErrors = () => {
        setUrlError("");
        setCustomLinkError("");
        setPasswordError("");
    };

    const validate = async () => {
        if (!url.trim()) return setUrlError("Please enter a valid URL.");
        if (!url.startsWith("http"))
            return setUrlError("URL must start with http:// or https://");
        if (!URL_REGEX.test(url)) return setUrlError("Please enter a valid URL.");

        if (url.includes(baseUrl.replace(/^https?:\/\//, ""))) {
            return setUrlError("You cannot shorten a link from this domain.");
        }

        if (await isBlockedDomain(url)) {
            return setUrlError("The provided URL is from a blocked domain.");
        }

        if (customLink) {
            if (!user?.isPremium)
                return setCustomLinkError("Premium required for custom links.");

            if (!/^[\w-]+$/.test(customLink))
                return setCustomLinkError("Invalid characters.");

            if (customLink.length < 3 || customLink.length > 30)
                return setCustomLinkError("3–30 characters required.");
        }

        if (protectionType === "password" && password.length < 4) {
            return setPasswordError("Password too short.");
        }

        if (protectionType === "private") {
            if (!user) return setPasswordError("Login required.");
            if (!sharedEmails.length)
                return setPasswordError("Add at least one email.");
        }

        return true;
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        resetErrors();
        setLoading(true);
        setShortenedUrl("");

        const isValid = await validate();
        if (isValid !== true) {
            setLoading(false);
            return;
        }

        try {
            const res = await fetch("/api/links", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    url,
                    customLink,
                    password: protectionType === "password" ? password : null,
                    isPrivate: protectionType === "private",
                    sharedEmails:
                        protectionType === "private"
                            ? sharedEmails.map((e) => e.email)
                            : [],
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                (customLink ? setCustomLinkError : setUrlError)(data.error);
                return;
            }

            setShortenedUrl(`${baseUrl}/${data.short_code}`);
            setPassword("");
            setSharedEmails([]);
            setProtectionType("none");
        } catch {
            setUrlError("Unexpected error occurred.");
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = () =>
        shortenedUrl && navigator.clipboard.writeText(shortenedUrl);

    return (
        <div className="relative isolate flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black overflow-hidden px-4 py-8 sm:px-6 lg:px-8">
            {showAuth && (
                <AuthModal
                    onLogin={async () => {
                        setShowAuth(false);
                        try {
                            const response = await fetch("/api/auth/me");
                            const data = await response.json();
                            if (data.user) {
                                setUser(data.user);
                            } else {
                                setUser(null);
                            }
                        } catch (error) {
                            console.error("Error refreshing user after login:", error);
                            setUser(null);
                        }
                    }}
                    onClose={() => setShowAuth(false)}
                />
            )}

            {openDashboard && user && (
                <DashboardModal onClose={() => setOpenDashboard(false)} user={user} />
            )}

            <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
                <Grainient
                    colors={
                        theme === "dark"
                            ? ["#000000", "#4F5EFE", "#0B0F3D"]
                            : ["#FAFAFA", "#A3ADFF", "#E4E7FF"]
                    }
                    lightMode={theme === "light"}
                    speed={0.25}
                    grainAmount={0.1}
                />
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
                                className={`text-[10px] sm:text-[11px] font-medium ${user.isPremium
                                        ? "text-[#FFC923]"
                                        : "text-zinc-500 dark:text-zinc-400"
                                    }`}
                            >
                                {user.isPremium ? (
                                    <div className="flex items-center gap-1">
                                        <CrownSVG className="sm:w-3" width={10} />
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

            <main className="w-full max-w-xl mt-12 sm:mt-0">
                <SpotlightCard
                    theme={theme}
                    spotlightColor="#4F5EFE"
                    intensity={0.22}
                    spotlightSize={320}
                    className="p-6! sm:p-10!"
                >
                    <div className="mb-8 flex">
                        <Image
                            src="/logo_text.svg"
                            alt="Nova"
                            width={140}
                            height={32}
                            className="sm:w-45 sm:h-10"
                            priority
                        />
                    </div>

                    <div className="mb-8">
                        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white">
                            Shorten your links.
                            <br />
                            <ShinyText
                                text="At the speed of light."
                                color="#4F5EFE"
                                shineColor={theme === "dark" ? "#ffffff" : "#b8c0ff"}
                                speed={2.5}
                                delay={1.5}
                            />
                        </h1>
                        <p className="mt-3 sm:mt-4 text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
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
                                    className={`h-11 sm:h-12 w-full pl-9 sm:pl-10 rounded-xl border ${urlError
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
                                    disabled={!user?.isPremium}
                                    className={`h-11 sm:h-12 w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-4 text-sm sm:text-md text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#4F5EFE] ${!user?.isPremium ? "cursor-not-allowed" : ""
                                        }`}
                                    style={{ paddingLeft: `${prefixPadding}px` }}
                                />
                                {user?.isPremium && (
                                    <div className="absolute inset-0.5 flex items-center justify-center gap-2 bg-white/60 dark:bg-black/60 backdrop-blur-sm rounded-xl opacity-0 hover:opacity-100 transition-opacity cursor-not-allowed px-2 sm:px-4">
                                        <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 font-semibold">
                                            <CrownSVG className="sm:w-5 shrink-0" />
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

                        <div className="border-t border-zinc-200 dark:border-zinc-700 pt-3 mt-1">
                            <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-3 flex items-center gap-2">
                                <Lock size={14} />
                                Protection options (optional)
                            </p>

                            <div className="flex gap-1 mb-3 rounded-xl bg-zinc-100 dark:bg-white/5 p-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setProtectionType("none");
                                        setPassword("");
                                        setSharedEmails([]);
                                    }}
                                    className={`flex-1 h-10 rounded-lg transition cursor-pointer font-medium text-sm flex items-center justify-center gap-2 ${protectionType === "none"
                                            ? "bg-[#4F5EFE] text-white"
                                            : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-white/10"
                                        }`}
                                >
                                    No Protection
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setProtectionType("password");
                                        setSharedEmails([]);
                                    }}
                                    className={`flex-1 h-10 rounded-lg transition cursor-pointer font-medium text-sm flex items-center justify-center gap-2 ${protectionType === "password"
                                            ? "bg-[#4F5EFE] text-white"
                                            : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-white/10"
                                        }`}
                                >
                                    <Lock size={16} />
                                    Password
                                </button>

                                {user && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setProtectionType("private");
                                            setPassword("");
                                        }}
                                        className={`flex-1 h-10 rounded-lg transition cursor-pointer font-medium text-sm flex items-center justify-center gap-2 ${protectionType === "private"
                                                ? "bg-[#4F5EFE] text-white"
                                                : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-white/10"
                                            }`}
                                    >
                                        <Mail size={16} />
                                        Private
                                    </button>
                                )}
                            </div>

                            {protectionType === "password" && (
                                <div className="relative flex flex-col animate-in fade-in slide-in-from-top-2 duration-200">
                                    <div className="relative flex items-center">
                                        <Lock className="absolute left-3 w-4 h-4 text-zinc-400 dark:text-zinc-300" />
                                        <input
                                            type="password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="Enter password (min. 4 characters)"
                                            className={`h-11 w-full pl-9 rounded-xl border ${passwordError
                                                    ? "border-red-500"
                                                    : "border-zinc-200 dark:border-zinc-700"
                                                } bg-white dark:bg-zinc-800 px-4 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#4F5EFE]`}
                                        />
                                    </div>
                                    {passwordError && (
                                        <p className="text-red-500 text-xs mt-1 px-1">
                                            {passwordError}
                                        </p>
                                    )}
                                </div>
                            )}

                            {protectionType === "private" && user && (
                                <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                                    <EmailInput
                                        value={sharedEmails}
                                        onChange={setSharedEmails}
                                        placeholder="Type email addresses to share with..."
                                        connectedUser={user}
                                    />
                                    {passwordError && (
                                        <p className="text-red-500 text-xs mt-1 px-1">
                                            {passwordError}
                                        </p>
                                    )}
                                </div>
                            )}

                            {protectionType === "private" && !user && (
                                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 animate-in fade-in slide-in-from-top-2 duration-200">
                                    <p className="text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
                                        <Lock size={14} />
                                        You must be logged in to create private links
                                    </p>
                                </div>
                            )}
                        </div>

                        <StarBorder
                            type="submit"
                            disabled={loading}
                            theme="dark"
                            color="#ffffff"
                            trailColor="#b8c0ff"
                            backgroundColor="#4F5EFE"
                            borderColor="#4F5EFE"
                            duration={5}
                            className="w-full mt-2"
                        >
                            {loading ? "Shortening..." : "Shorten link"}
                        </StarBorder>
                    </form>

                    <div className="mt-6 sm:mt-8 p-4 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 min-h-15 flex flex-col items-center justify-center gap-3">
                        {shortenedUrl ? (
                            <div className="flex flex-col items-center gap-3 w-full animate-in fade-in slide-in-from-bottom-2">
                                <span className="font-medium text-[#4F5EFE] break-all text-center text-sm sm:text-base px-2">
                                    {shortenedUrl}
                                </span>
                                <div className="flex gap-2">
                                    <ClickSpark sparkColor="#4F5EFE" sparkCount={10} sparkRadius={26}>
                                        <button
                                            onClick={copyToClipboard}
                                            aria-label="Copy link"
                                            className="p-2 rounded-lg bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-600 transition"
                                        >
                                            <Copy size={16} className="sm:w-4.5 sm:h-4.5" />
                                        </button>
                                    </ClickSpark>
                                    <a
                                        href={shortenedUrl}
                                        target="_blank"
                                        aria-label="Open link"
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

                    <div className="mt-8 sm:mt-10 text-center text-[10px] sm:text-xs text-zinc-400 px-2 space-x-2">
                        <button onClick={() => setLegalModal("legal")} className="underline">
                            Mentions légales
                        </button>
                        ·
                        <button
                            onClick={() => setLegalModal("privacy")}
                            className="underline"
                        >
                            Confidentialité
                        </button>
                        ·
                        <button onClick={() => setLegalModal("cgu")} className="underline">
                            CGU
                        </button>
                        <div className="mt-2">
                            © {new Date().getFullYear()} Nova – Libnaus Studio – Developed by{" "}
                            <LinkNext
                                href="https://bento.me/axeno"
                                className="underline"
                                target="_blank"
                            >
                                Axeno
                            </LinkNext>
                        </div>
                    </div>
                </SpotlightCard>
            </main>
            {legalModal && (
                <LegalModal type={legalModal} onClose={() => setLegalModal(null)} />
            )}
        </div>
    );
}
