"use client";
import Modal from "@/components/modal";

import { useEffect, useMemo, useState } from "react";
import {
    X,
    Link2,
    MousePointerClick,
    ExternalLink,
    ShieldAlert,
} from "lucide-react";
import { User } from "@/types";
import AdminPanel from "@/components/admin-panel";

interface DashboardModalProps {
    onClose: () => void;
    user: User;
    onSelfPremiumChange: (isPremium: boolean) => void;
}

interface UserLink {
    id: number;
    original_url: string;
    short_code: string;
    custom: boolean;
    clicks: number;
    created_at: string;
}

type Page = "links" | "admin";

export default function DashboardModal({
    onClose,
    user,
    onSelfPremiumChange,
}: DashboardModalProps) {
    const [links, setLinks] = useState<UserLink[]>([]);
    const [loading, setLoading] = useState(true);
    const [activePage, setActivePage] = useState<Page>("links");

    const baseUrl = useMemo(() => {
        if (typeof window === "undefined") return "";
        return window.location.origin;
    }, []);

    useEffect(() => {
        if (activePage !== "links") return;

        const fetchLinks = async () => {
            try {
                const response = await fetch("/api/dashboard/links");
                const data = await response.json();
                if (response.ok) setLinks(data.links);
            } catch (err) {
                console.error(err);
            }
        };

        fetchLinks().finally(() => setLoading(false));
    }, [activePage]);

    return (
        <Modal title="Dashboard" onClose={onClose} className="h-[calc(100dvh-2rem)] max-w-7xl" cardClassName="flex h-full flex-col sm:flex-row">
            <aside className="flex w-full shrink-0 flex-row border-b border-zinc-200 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 sm:w-64 sm:flex-col sm:border-b-0 sm:border-r">
                <div className="hidden px-6 py-5 text-lg font-bold sm:block">Dashboard</div>

                <div className="flex-1 px-3 py-2 sm:flex-none sm:py-0">
                    <p className="mb-1 hidden px-3 text-xs font-semibold uppercase tracking-wide text-zinc-400 sm:block">
                        Dashboard
                    </p>

                    <SidebarItem
                        icon={<Link2 size={18} />}
                        label="Your links"
                        active={activePage === "links"}
                        onClick={() => setActivePage("links")}
                    />
                </div>

                {user.rank === "admin" && (
                    <div className="flex-1 px-3 py-2 sm:mt-6 sm:flex-none sm:py-0">
                        <p className="mb-1 hidden px-3 text-xs font-semibold uppercase tracking-wide text-red-500 sm:block">
                            Administrator
                        </p>

                        <SidebarItem
                            icon={<ShieldAlert size={18} />}
                            label="Admin panel"
                            active={activePage === "admin"}
                            danger
                            onClick={() => setActivePage("admin")}
                        />
                    </div>
                )}
            </aside>

            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-zinc-200 dark:border-zinc-700">
                    <h2 className="text-lg sm:text-2xl font-bold flex items-center gap-3">
                        {activePage === "links" && <Link2 className="text-[#4F5EFE]" />}
                        {activePage === "admin" && (
                            <ShieldAlert className="text-red-500" />
                        )}
                        {activePage === "links" ? "Your links" : "Admin panel"}
                    </h2>

                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 transition"
                    >
                        <X />
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto">
                    {activePage === "links" && (
                        <>
                            {loading ? (
                                <div className="flex items-center justify-center h-full">
                                    <div className="w-6 h-6 border-2 border-[#4F5EFE]/30 border-t-[#4F5EFE] rounded-full animate-spin" />
                                </div>
                            ) : links.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full text-zinc-500 gap-2">
                                    <Link2 size={32} />
                                    <p>You haven't created any links yet.</p>
                                </div>
                            ) : (
                                <div className="space-y-3 p-4 sm:p-6">
                                    {links.map((link) => (
                                        <div
                                            key={link.id}
                                            className="group flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/40 hover:shadow-md transition"
                                        >
                                            <div className="flex flex-col gap-1 overflow-hidden">
                                                <span className="font-semibold truncate">
                                                    {baseUrl}/{link.short_code}
                                                </span>
                                                <span className="text-sm text-zinc-500 truncate">
                                                    {link.original_url}
                                                </span>
                                                <span className="text-xs text-zinc-400">
                                                    Created{" "}
                                                    {new Date(link.created_at).toLocaleDateString()}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-[#4F5EFE]/15 text-[#4F5EFE] text-sm font-medium">
                                                    <MousePointerClick size={14} />
                                                    {link.clicks}
                                                </div>

                                                <a
                                                    href={`${baseUrl}/${link.short_code}`}
                                                    target="_blank"
                                                    className="opacity-0 group-hover:opacity-100 transition p-2 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700"
                                                >
                                                    <ExternalLink size={16} />
                                                </a>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}

                    {activePage === "admin" && user.rank === "admin" && (
                        <AdminPanel
                            currentUser={user}
                            onSelfPremiumChange={onSelfPremiumChange}
                        />
                    )}
                </div>
            </div>
        </Modal>
    );
}

function SidebarItem({
    icon,
    label,
    active,
    onClick,
}: {
    icon: React.ReactNode;
    label: string;
    active: boolean;
    danger?: boolean;
    onClick: () => void;
}) {
    return (
        <button
            onClick={onClick}
            className={`flex items-center gap-3 w-full px-4 py-2.5 rounded-xl text-sm font-medium transition ${active
                ? "bg-[#4F5EFE]/15 text-[#4F5EFE]"
                : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
        >
            {icon}
            {label}
        </button>
    );
}

