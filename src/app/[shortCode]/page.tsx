"use client";

import { useEffect } from "react";
import { notFound } from "next/navigation";
import Loading from "./loading";

type Props = {
  params: Promise<{ shortCode: string }>;
};

export default function RedirectPage({ params }: Props) {
  useEffect(() => {
    const doRedirect = async () => {
      try {
        const { shortCode } = await params;
        if (!shortCode) {
          notFound();
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
        window.location.replace(`/api/links/${shortCode}`);
      } catch {
        notFound();
      }
    };
    void doRedirect();
  }, [params]);

  return <Loading />;
}
