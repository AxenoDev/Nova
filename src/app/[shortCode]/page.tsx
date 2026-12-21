import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import PasswordPrompt from "@/components/pwd-prompt";
import PrivateAccessDenied from "@/components/privateaccessdenied";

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
    headers: {
      cookie: headersList.get("cookie") || "",
    },
  });

  if (!res.ok) {
    const data = await res.json();

    if (data.requiresPassword) {
      return <PasswordPrompt shortCode={shortCode} />;
    }

    if (data.isPrivate && (data.requiresAuth || data.accessDenied)) {
      return <PrivateAccessDenied requiresAuth={data.requiresAuth} />;
    }

    notFound();
  }

  const data = await res.json();

  if (data.original_url) {
    redirect(data.original_url);
  }

  notFound();
}
