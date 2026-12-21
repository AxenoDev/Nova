"use client";

import { ReactNode } from "react";
import { useTheme } from "next-themes";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import SpotlightCard from "@/components/bits/SpotlightCard";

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
        <SpotlightCard
          theme={resolvedTheme === "light" ? "light" : "dark"}
          spotlightColor="#4F5EFE"
          intensity={0.2}
          spotlightSize={320}
          className={`p-0! ${cardClassName}`}
        >
          {children}
        </SpotlightCard>
      </DialogContent>
    </Dialog>
  );
}
