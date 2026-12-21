import { clsx, type ClassValue } from "clsx"
import { createHash } from "crypto";
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

export function getGravatarUrl(email: string, size: number = 80): string {
  const normalizedEmail = email.trim().toLowerCase();
  const emailHash = sha256(normalizedEmail);
  return `https://www.gravatar.com/avatar/${emailHash}?s=${size}&d=identicon`;
}

export function isValidEmail(email: string) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export async function isDisposableEmail(email: string) {
  try {
    const res = await fetch('https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/refs/heads/main/disposable_email_blocklist.conf');

    const text = await res.text();
    const domainList = text.split('\n').map(e => e.trim());

    const domain = email.split('@')[1].toLowerCase();
    return domainList.includes(domain);
  }
  catch (error) {
    console.error('Error fetching disposable email list:', error);
    return true;
  }
}

export async function isBlockedDomain(url: string): Promise<boolean> {
  try {
    const parsed = new URL(url).hostname;

    const sources = [
      'https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts',
      'https://raw.githubusercontent.com/phishdestroy/destroylist/main/list.txt',
      'https://raw.githubusercontent.com/flinteger/dnss-blocklists/release/blocklists/malicious.domains.txt',
      'https://lists.cyberhost.uk/malware_domains_only.txt'
    ];

    for (const src of sources) {
      const res = await fetch(src);
      const text = await res.text();
      const domains = text.split('\n').map(d => d.trim().toLowerCase());
      if (domains.includes(parsed)) return true;
    }

    return false;
  } catch (error) {
    console.error('Error checking blocklists:', error);
    return false;
  }
}