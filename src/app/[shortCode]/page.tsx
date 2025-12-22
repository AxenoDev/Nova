"use client";

import { supabase } from "@/lib/supabaseClient";
import { redirect, notFound } from "next/navigation";

type Props = {
  params: Promise<{ shortCode: string }>;
};

export default async function RedirectPage({ params }: Props) {
  const { shortCode } = await params;

  const { data, error } = await supabase
    .from("links")
    .select("original_url")
    .eq("short_code", shortCode)
    .single();

  if (error || !data) {
    notFound();
  }

  await new Promise((r) => setTimeout(r, 2000));

  redirect(data.original_url);
}
