"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Sun, Moon, Laptop } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function ThemeToggle() {
    const { theme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    useEffect(() => setMounted(true), []);
    if (!mounted) return null;

    const iconColor = "text-zinc-900 dark:text-zinc-100";

    const currentThemeIcon =
        theme === "dark" ? (
            <Moon className={`w-5 h-5 ${iconColor}`} />
        ) : theme === "light" ? (
            <Sun className={`w-5 h-5 ${iconColor}`} />
        ) : (
            <Laptop className={`w-5 h-5 ${iconColor}`} />
        );

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button className="cursor-pointer flex h-10 w-10 items-center justify-center rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800">
                    {currentThemeIcon}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-44 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-2 space-y-2">
                <DropdownMenuItem
                    onClick={() => setTheme("light")}
                    className={`cursor-pointer flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors ${theme === "light"
                        ? "bg-zinc-100 dark:bg-zinc-800 font-semibold"
                        : ""
                        }`}
                >
                    <Sun className="w-4 h-4" /> Light
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => setTheme("dark")}
                    className={`cursor-pointer flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors ${theme === "dark" ? "bg-zinc-100 dark:bg-zinc-800 font-semibold" : ""
                        }`}
                >
                    <Moon className="w-4 h-4" /> Dark
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => setTheme("system")}
                    className={`cursor-pointer flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors ${theme === "system"
                        ? "bg-zinc-100 dark:bg-zinc-800 font-semibold"
                        : ""
                        }`}
                >
                    <Laptop className="w-4 h-4" /> System
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
