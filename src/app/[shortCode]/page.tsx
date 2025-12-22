import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";

type Props = {
  params: Promise<{ shortCode: string }>;
};

export default async function RedirectPage({ params }: Props) {
  const { shortCode } = await params;

  const headersList = await headers();
  const host = headersList.get("host");
  const protocol = headersList.get("x-forwarded-proto") || "http";
  const baseUrl = `${protocol}://${host}`;

  const res = await fetch(`${baseUrl}/api/links/${shortCode}`, {
    cache: "no-store",
  });

  if (!res.ok) {
    notFound();
  }

  const data = await res.json();

  if (data.original_url) {
    redirect(data.original_url);
  }

  notFound();
}
