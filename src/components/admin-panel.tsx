"use client";

import { FormEvent, useEffect, useState } from "react";
import {
    Activity,
    Crown,
    Link2,
    LoaderCircle,
    MousePointerClick,
    RefreshCw,
    Search,
    ShieldAlert,
    Trash2,
    Users,
} from "lucide-react";
import Link from "next/link";
import { User } from "@/types";

type AdminTab = "overview" | "users" | "links";
type Role = "admin" | "member";

interface AdminPanelProps {
    currentUser: User;
    onSelfPremiumChange: (isPremium: boolean) => void;
}

interface Overview {
    totalUsers: number;
    premiumUsers: number;
    totalLinks: number;
    totalClicks: number;
}

interface AdminUser {
    id: number;
    username: string;
    email: string;
    isPremium: boolean;
    rank: Role;
    createdAt: string;
}

interface AdminLink {
    id: number;
    shortCode: string;
    originalUrl: string;
    custom: boolean;
    isPrivate: boolean;
    clicks: number;
    createdAt: string;
    username: string | null;
    email: string | null;
}

interface ApiError {
    error?: string;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
    const response = await fetch(url, init);
    const data = (await response.json()) as T & ApiError;

    if (!response.ok) {
        throw new Error(data.error || "The request could not be completed.");
    }

    return data;
}

function errorMessage(error: unknown) {
    return error instanceof Error ? error.message : "Something went wrong.";
}

function displayDate(value: string) {
    return new Date(value).toLocaleDateString();
}

export default function AdminPanel({
    currentUser,
    onSelfPremiumChange,
}: AdminPanelProps) {
    const [activeTab, setActiveTab] = useState<AdminTab>("overview");
    const [overview, setOverview] = useState<Overview | null>(null);
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [links, setLinks] = useState<AdminLink[]>([]);
    const [userSearch, setUserSearch] = useState("");
    const [linkSearch, setLinkSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [pendingAction, setPendingAction] = useState<string | null>(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const loadOverview = async () => {
        setLoading(true);
        setError("");
        try {
            setOverview(await requestJson<Overview>("/api/admin/overview"));
        } catch (requestError) {
            setError(errorMessage(requestError));
        } finally {
            setLoading(false);
        }
    };

    const loadUsers = async (search = userSearch) => {
        setLoading(true);
        setError("");
        try {
            const query = new URLSearchParams({ q: search });
            const result = await requestJson<{ users: AdminUser[] }>(
                `/api/admin/users?${query.toString()}`
            );
            setUsers(result.users);
        } catch (requestError) {
            setError(errorMessage(requestError));
        } finally {
            setLoading(false);
        }
    };

    const loadLinks = async (search = linkSearch) => {
        setLoading(true);
        setError("");
        try {
            const query = new URLSearchParams({ q: search });
            const result = await requestJson<{ links: AdminLink[] }>(
                `/api/admin/links?${query.toString()}`
            );
            setLinks(result.links);
        } catch (requestError) {
            setError(errorMessage(requestError));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        requestJson<Overview>("/api/admin/overview")
            .then((data) => {
                if (active) setOverview(data);
            })
            .catch((requestError: unknown) => {
                if (active) setError(errorMessage(requestError));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    const changeTab = (tab: AdminTab) => {
        setActiveTab(tab);
        setError("");
        setNotice("");
        if (tab === "overview") void loadOverview();
        if (tab === "users") void loadUsers(userSearch);
        if (tab === "links") void loadLinks(linkSearch);
    };

    const submitUserSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void loadUsers(userSearch);
    };

    const submitLinkSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void loadLinks(linkSearch);
    };

    const updateUser = async (
        target: AdminUser,
        change: { isPremium: boolean } | { role: Role }
    ) => {
        setPendingAction(`user-${target.id}`);
        setError("");
        setNotice("");

        try {
            const result = await requestJson<{ user: Pick<AdminUser, "id" | "isPremium" | "rank"> }>(
                `/api/admin/users/${target.id}`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(change),
                }
            );

            setUsers((current) =>
                current.map((user) =>
                    user.id === target.id ? { ...user, ...result.user } : user
                )
            );
            if (target.id === currentUser.id && "isPremium" in change) {
                onSelfPremiumChange(result.user.isPremium);
            }
            setNotice(`${target.username} was updated.`);
            await loadOverview();
        } catch (requestError) {
            setError(errorMessage(requestError));
        } finally {
            setPendingAction(null);
        }
    };

    const changeRole = (target: AdminUser, role: Role) => {
        if (target.rank === role) return;
        const action =
            role === "admin"
                ? `Grant administrator access to ${target.username}?`
                : `Remove administrator access from ${target.username}?`;
        if (window.confirm(action)) {
            void updateUser(target, { role });
        }
    };

    const deleteUser = async (target: AdminUser) => {
        const confirmed = window.confirm(
            `Delete ${target.username} and all links owned by this account? This cannot be undone.`
        );
        if (!confirmed) return;

        setPendingAction(`user-${target.id}`);
        setError("");
        setNotice("");
        try {
            await requestJson<{ deleted: boolean }>(`/api/admin/users/${target.id}`, {
                method: "DELETE",
            });
            setUsers((current) => current.filter((user) => user.id !== target.id));
            setNotice(`${target.username} and their links were deleted.`);
            await loadOverview();
        } catch (requestError) {
            setError(errorMessage(requestError));
        } finally {
            setPendingAction(null);
        }
    };

    const deleteLink = async (target: AdminLink) => {
        const confirmed = window.confirm(
            `Delete the link /${target.shortCode}? This cannot be undone.`
        );
        if (!confirmed) return;

        setPendingAction(`link-${target.id}`);
        setError("");
        setNotice("");
        try {
            await requestJson<{ deleted: boolean }>(`/api/admin/links/${target.id}`, {
                method: "DELETE",
            });
            setLinks((current) => current.filter((link) => link.id !== target.id));
            setNotice(`/${target.shortCode} was deleted.`);
            await loadOverview();
        } catch (requestError) {
            setError(errorMessage(requestError));
        } finally {
            setPendingAction(null);
        }
    };

    const refresh = () => {
        if (activeTab === "overview") void loadOverview();
        if (activeTab === "users") void loadUsers();
        if (activeTab === "links") void loadLinks();
    };

    return (
        <section className="space-y-4 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Manage Nova users, links, and Premium access.
                </p>
                <button
                    type="button"
                    onClick={refresh}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-600 transition hover:border-[#4F5EFE]/50 hover:text-[#4F5EFE] disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300"
                >
                    {loading ? (
                        <LoaderCircle size={14} className="animate-spin" />
                    ) : (
                        <RefreshCw size={14} />
                    )}
                    Refresh
                </button>
            </div>

            <div role="tablist" className="flex gap-2 overflow-x-auto border-b border-zinc-200 pb-2 dark:border-zinc-700">
                <AdminTabButton
                    icon={<Activity size={15} />}
                    label="Overview"
                    active={activeTab === "overview"}
                    onClick={() => changeTab("overview")}
                />
                <AdminTabButton
                    icon={<Users size={15} />}
                    label="Users"
                    active={activeTab === "users"}
                    onClick={() => changeTab("users")}
                />
                <AdminTabButton
                    icon={<Link2 size={15} />}
                    label="Links"
                    active={activeTab === "links"}
                    onClick={() => changeTab("links")}
                />
            </div>

            {error && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                    {error}
                </p>
            )}
            {notice && (
                <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                    {notice}
                </p>
            )}

            {activeTab === "overview" && (
                <div className="space-y-4">
                    {loading && !overview ? (
                        <LoadingState />
                    ) : overview ? (
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            <StatCard
                                icon={<Users size={18} />}
                                label="Total users"
                                value={overview.totalUsers}
                                tone="blue"
                            />
                            <StatCard
                                icon={<Crown size={18} />}
                                label="Premium users"
                                value={overview.premiumUsers}
                                tone="amber"
                            />
                            <StatCard
                                icon={<Link2 size={18} />}
                                label="Short links"
                                value={overview.totalLinks}
                                tone="violet"
                            />
                            <StatCard
                                icon={<MousePointerClick size={18} />}
                                label="Total clicks"
                                value={overview.totalClicks}
                                tone="green"
                            />
                        </div>
                    ) : (
                        <EmptyState message="No overview data is available." />
                    )}

                    <div className="rounded-2xl border border-red-200 bg-red-50/80 p-4 dark:border-red-500/20 dark:bg-red-500/5">
                        <div className="flex items-start gap-3">
                            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-red-500" />
                            <div>
                                <h3 className="text-sm font-semibold text-red-700 dark:text-red-300">
                                    Administrator access
                                </h3>
                                <p className="mt-1 text-xs leading-5 text-red-600/90 dark:text-red-300/80">
                                    Role changes and deletions are protected by server-side checks.
                                    The final administrator cannot be removed or demoted.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === "users" && (
                <div className="space-y-4">
                    <form onSubmit={submitUserSearch} className="flex gap-2">
                        <label className="relative min-w-0 flex-1">
                            <span className="sr-only">Search users</span>
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                            <input
                                value={userSearch}
                                onChange={(event) => setUserSearch(event.target.value)}
                                placeholder="Search username or email"
                                className="h-10 w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-[#4F5EFE] dark:border-zinc-700 dark:bg-zinc-900"
                            />
                        </label>
                        <button
                            type="submit"
                            className="rounded-xl bg-[#4F5EFE] px-4 text-sm font-medium text-white transition hover:brightness-110"
                        >
                            Search
                        </button>
                    </form>

                    {loading && !users.length ? (
                        <LoadingState />
                    ) : users.length ? (
                        <div className="space-y-3">
                            {users.map((target) => {
                                const isPending = pendingAction === `user-${target.id}`;
                                const isSelf = target.id === currentUser.id;
                                return (
                                    <article
                                        key={target.id}
                                        className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900/60"
                                    >
                                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h3 className="truncate font-semibold">{target.username}</h3>
                                                    {isSelf && (
                                                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800">
                                                            You
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="mt-1 truncate text-sm text-zinc-500 dark:text-zinc-400">
                                                    {target.email}
                                                </p>
                                                <p className="mt-1 text-xs text-zinc-400">
                                                    Joined {displayDate(target.createdAt)}
                                                </p>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    disabled={isPending}
                                                    onClick={() =>
                                                        void updateUser(target, {
                                                            isPremium: !target.isPremium,
                                                        })
                                                    }
                                                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition disabled:opacity-50 ${
                                                        target.isPremium
                                                            ? "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                                                            : "border-zinc-200 text-zinc-600 hover:border-amber-300 hover:text-amber-700 dark:border-zinc-700 dark:text-zinc-300"
                                                    }`}
                                                >
                                                    <Crown size={14} />
                                                    {target.isPremium ? "Premium" : "Grant Premium"}
                                                </button>
                                                <label className="sr-only" htmlFor={`role-${target.id}`}>
                                                    Role for {target.username}
                                                </label>
                                                <select
                                                    id={`role-${target.id}`}
                                                    value={target.rank}
                                                    disabled={isPending || isSelf}
                                                    onChange={(event) =>
                                                        changeRole(target, event.target.value as Role)
                                                    }
                                                    className="h-9 rounded-lg border border-zinc-200 bg-white px-2 text-xs font-medium disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800"
                                                >
                                                    <option value="member">Member</option>
                                                    <option value="admin">Admin</option>
                                                </select>
                                                <button
                                                    type="button"
                                                    aria-label={`Delete ${target.username}`}
                                                    title={isSelf ? "You cannot delete your own account" : "Delete user and their links"}
                                                    disabled={isPending || isSelf}
                                                    onClick={() => void deleteUser(target)}
                                                    className="inline-flex size-9 items-center justify-center rounded-lg border border-red-200 text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-500/20 dark:hover:bg-red-500/10"
                                                >
                                                    {isPending ? (
                                                        <LoaderCircle size={15} className="animate-spin" />
                                                    ) : (
                                                        <Trash2 size={15} />
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                            <p className="text-center text-xs text-zinc-400">
                                Showing up to 100 users. Refine the search to find others.
                            </p>
                        </div>
                    ) : (
                        <EmptyState message="No users match this search." />
                    )}
                </div>
            )}

            {activeTab === "links" && (
                <div className="space-y-4">
                    <form onSubmit={submitLinkSearch} className="flex gap-2">
                        <label className="relative min-w-0 flex-1">
                            <span className="sr-only">Search links</span>
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                            <input
                                value={linkSearch}
                                onChange={(event) => setLinkSearch(event.target.value)}
                                placeholder="Search short URL, destination, or owner"
                                className="h-10 w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-[#4F5EFE] dark:border-zinc-700 dark:bg-zinc-900"
                            />
                        </label>
                        <button
                            type="submit"
                            className="rounded-xl bg-[#4F5EFE] px-4 text-sm font-medium text-white transition hover:brightness-110"
                        >
                            Search
                        </button>
                    </form>

                    {loading && !links.length ? (
                        <LoadingState />
                    ) : links.length ? (
                        <div className="space-y-3">
                            {links.map((target) => {
                                const isPending = pendingAction === `link-${target.id}`;
                                return (
                                    <article
                                        key={target.id}
                                        className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900/60 sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    href={`/${target.shortCode}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="truncate font-semibold text-[#4F5EFE] hover:underline"
                                                >
                                                    /{target.shortCode}
                                                </Link>
                                                {target.custom && (
                                                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-medium text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
                                                        Custom
                                                    </span>
                                                )}
                                                {target.isPrivate && (
                                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                                                        Private
                                                    </span>
                                                )}
                                            </div>
                                            <a
                                                href={target.originalUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="mt-1 block truncate text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
                                            >
                                                {target.originalUrl}
                                            </a>
                                            <p className="mt-1 text-xs text-zinc-400">
                                                {target.username ?? "Guest"} · {target.email ?? "No account"} ·{" "}
                                                {target.clicks.toLocaleString()} clicks · {displayDate(target.createdAt)}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label={`Delete /${target.shortCode}`}
                                            disabled={isPending}
                                            onClick={() => void deleteLink(target)}
                                            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-red-200 px-3 text-xs font-medium text-red-500 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-500/20 dark:hover:bg-red-500/10"
                                        >
                                            {isPending ? (
                                                <LoaderCircle size={14} className="animate-spin" />
                                            ) : (
                                                <Trash2 size={14} />
                                            )}
                                            Delete link
                                        </button>
                                    </article>
                                );
                            })}
                            <p className="text-center text-xs text-zinc-400">
                                Showing up to 100 links. Refine the search to find others.
                            </p>
                        </div>
                    ) : (
                        <EmptyState message="No links match this search." />
                    )}
                </div>
            )}
        </section>
    );
}

function AdminTabButton({
    icon,
    label,
    active,
    onClick,
}: {
    icon: React.ReactNode;
    label: string;
    active: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            role="tab"
            aria-selected={active}
            onClick={onClick}
            className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                    ? "bg-[#4F5EFE]/10 text-[#4F5EFE]"
                    : "text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
        >
            {icon}
            {label}
        </button>
    );
}

function StatCard({
    icon,
    label,
    value,
    tone,
}: {
    icon: React.ReactNode;
    label: string;
    value: number;
    tone: "blue" | "amber" | "violet" | "green";
}) {
    const tones = {
        blue: "bg-blue-500/10 text-blue-600 dark:text-blue-300",
        amber: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
        violet: "bg-violet-500/10 text-violet-600 dark:text-violet-300",
        green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
    };

    return (
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900/60">
            <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-zinc-500 dark:text-zinc-400">{label}</span>
                <span className={`flex size-9 items-center justify-center rounded-xl ${tones[tone]}`}>
                    {icon}
                </span>
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight">
                {value.toLocaleString()}
            </p>
        </div>
    );
}

function LoadingState() {
    return (
        <div className="flex min-h-40 items-center justify-center text-zinc-400">
            <LoaderCircle size={22} className="animate-spin" />
        </div>
    );
}

function EmptyState({ message }: { message: string }) {
    return (
        <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-300 text-center text-sm text-zinc-500 dark:border-zinc-700">
            <Users size={22} />
            {message}
        </div>
    );
}
