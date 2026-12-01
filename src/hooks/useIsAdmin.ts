import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';

/**
 * SHA-256 of the admin's email (lower-case). Only the hash ships in the
 * bundle, so the address itself isn't published with the app's code.
 */
const ADMIN_EMAIL_SHA256 = new Set([
  'cbc0cdbe2d2ae4f39d2ad43cd475f9931f1aee0241558fedefcf4bb3d607aa05',
]);

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Whether an email's SHA-256 (trimmed, lower-case) is in the given admin set. */
export async function isAdminEmail(
  email: string,
  hashes: ReadonlySet<string> = ADMIN_EMAIL_SHA256,
): Promise<boolean> {
  const normalised = email.trim().toLowerCase();
  if (!normalised || !globalThis.crypto?.subtle) return false;
  return hashes.has(await sha256Hex(normalised));
}

/** True when the signed-in user is the app's admin (can force data updates). */
export function useIsAdmin(): boolean {
  const { user } = useAuth();
  const email = user?.email?.trim().toLowerCase() ?? '';
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!email) {
      setIsAdmin(false);
      return;
    }
    void isAdminEmail(email).then((match) => alive && setIsAdmin(match));
    return () => {
      alive = false;
    };
  }, [email]);

  return isAdmin;
}
