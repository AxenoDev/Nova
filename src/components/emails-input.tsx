"use client";

import { useState, useRef, useEffect } from "react";
import { X, Mail, Users } from "lucide-react";
import Image from "next/image";
import { getGravatarUrl } from "@/lib/utils";

type EmailTag = {
  email: string;
  id: string;
};

type Props = {
  value: EmailTag[];
  onChange: (emails: EmailTag[]) => void;
  placeholder?: string;
  connectedUser?: any;
};

type Suggestion = {
  email: string;
  id: string;
  username: string;
};

export default function EmailInput({
  value,
  onChange,
  placeholder,
  connectedUser,
}: Props) {
  const [inputValue, setInputValue] = useState("");
  const [userSuggestions, setUserSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchUserSuggestions = async (query: string) => {
    if (!query || query.length < 2) {
      setUserSuggestions([]);
      return;
    }

    try {
      const res = await fetch(
        `/api/users/search?q=${encodeURIComponent(query)}`
      );
      if (res.ok) {
        const data = await res.json();
        setUserSuggestions(
          data.users
            .map((u: any) => ({
              id: u.id,
              email: u.email,
              username: u.username,
            }))
            .filter(
              (u: Suggestion) =>
                !value.find((e) => e.email === u.email) &&
                (!connectedUser || connectedUser.email !== u.email)
            )
        );
      }
    } catch (err) {
      console.error("Error fetching suggestions:", err);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    setSelectedIndex(-1);

    if (val.includes(",") || (val.includes(" ") && val.trim().includes("@"))) {
      const emails = val.split(/[,\s]+/).filter((e) => e.trim());
      emails.forEach((email) => addEmail(email.trim()));
      setInputValue("");
      setUserSuggestions([]);
      setShowSuggestions(false);
    } else {
      if (val.length >= 2) fetchUserSuggestions(val);
      else setUserSuggestions([]);

      setShowSuggestions(val.length >= 1);
    }
  };

  const addEmail = (email: string) => {
    if (!email) return;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return;
    if (value.find((e) => e.email === email)) return;
    if (connectedUser && connectedUser.email === email) return;

    onChange([...value, { email, id: Math.random().toString(36) }]);
  };

  const removeEmail = (id: string) => {
    onChange(value.filter((e) => e.id !== id));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && inputValue) {
      e.preventDefault();
      if (selectedIndex >= 0 && userSuggestions[selectedIndex]) {
        addEmail(userSuggestions[selectedIndex].email);
      } else {
        addEmail(inputValue);
      }
      setInputValue("");
      setUserSuggestions([]);
      setShowSuggestions(false);
      setSelectedIndex(-1);
    } else if (e.key === "Backspace" && !inputValue && value.length > 0) {
      removeEmail(value[value.length - 1].id);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev < userSuggestions.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
      setSelectedIndex(-1);
    } else if (
      e.key === "Tab" &&
      selectedIndex >= 0 &&
      userSuggestions[selectedIndex]
    ) {
      e.preventDefault();
      setInputValue(userSuggestions[selectedIndex].email);
      setSelectedIndex(-1);
    }
  };

  const selectSuggestion = (email: string) => {
    addEmail(email);
    setInputValue("");
    setUserSuggestions([]);
    setShowSuggestions(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  return (
    <div className="relative">
      <div className="relative min-h-11 w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 flex flex-wrap gap-2 items-center focus-within:ring-2 focus-within:ring-[#4F5EFE]">
        <Mail className="w-4 h-4 text-zinc-400 shrink-0" />

        {value.map((emailTag) => (
          <div
            key={emailTag.id}
            className="flex items-center gap-2 bg-[#4F5EFE]/10 dark:bg-[#4F5EFE]/20 rounded-lg px-2 py-1"
          >
            <Image
              src={getGravatarUrl(emailTag.email, 20)}
              alt={emailTag.email}
              width={20}
              height={20}
              className="rounded-full"
            />
            <span className="text-xs font-medium text-zinc-900 dark:text-white">
              {emailTag.email}
            </span>
            <button
              type="button"
              onClick={() => removeEmail(emailTag.id)}
              className="text-zinc-500 hover:text-red-500 transition cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        ))}

        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => inputValue.length >= 1 && setShowSuggestions(true)}
          placeholder={value.length === 0 ? placeholder : ""}
          className="flex-1 min-w-32 bg-transparent text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none"
        />
      </div>

      {showSuggestions && userSuggestions.length > 0 && (
        <div
          ref={suggestionsRef}
          className="absolute z-50 w-full mt-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 shadow-xl overflow-hidden"
        >
          <div className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900">
            <Users size={14} />
            Suggested users
          </div>

          <div className="max-h-64 overflow-y-auto">
            {userSuggestions.map((user, index) => (
              <button
                key={user.email}
                type="button"
                onClick={() => selectSuggestion(user.email)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all border-b border-zinc-100 dark:border-zinc-700 last:border-none ${
                  index === selectedIndex
                    ? "bg-[#4F5EFE]/10 dark:bg-[#4F5EFE]/20"
                    : "hover:bg-zinc-50 dark:hover:bg-zinc-700"
                }`}
              >
                <div className="relative">
                  <Image
                    src={getGravatarUrl(user.email, 36)}
                    alt={user.email}
                    width={36}
                    height={36}
                    className="rounded-full ring-2 ring-white dark:ring-zinc-800"
                  />
                </div>

                <div className="flex flex-col leading-tight">
                  <span className="text-sm font-semibold text-zinc-900 dark:text-white">
                    {user.username}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {user.email}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
