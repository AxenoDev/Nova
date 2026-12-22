"use client";

import { ReactNode } from "react";
import { useTheme } from "next-themes";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type Props = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  cardClassName?: string;
};

export default function Modal({
  title,
  onClose,
  children,
  className,
  cardClassName = "",
}: Props) {
  const { resolvedTheme } = useTheme();

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={className}>
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <div
          className={`relative isolate overflow-hidden rounded-3xl p-0! ${cardClassName}`}
          style={{
            backgroundColor: resolvedTheme === "light" ? "#ffffff" : "#111111",
            boxShadow:
              resolvedTheme === "light"
                ? "0 1px 2px rgba(24, 24, 27, 0.04), 0 18px 40px -20px rgba(24, 24, 27, 0.16)"
                : "0 24px 48px -24px rgba(0, 0, 0, 0.6)",
          }}
        >
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}
