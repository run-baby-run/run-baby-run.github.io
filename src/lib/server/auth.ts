import { createHmac, timingSafeEqual } from 'node:crypto';
import type { AstroCookies } from 'astro';

/**
 * One shared admin password (ADMIN_PASSWORD), and a session cookie signed with
 * SESSION_SECRET. The cookie holds only its expiry and a signature, so changing
 * either variable on Vercel logs everybody out.
 */
export const COOKIE = 'rbr_admin';
const DAYS = 14;

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET must be set (32+ characters)');
  return s;
}

const sign = (payload: string) => createHmac('sha256', secret()).update(payload).digest('base64url');

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function passwordMatches(attempt: string): boolean {
  const real = process.env.ADMIN_PASSWORD;
  if (!real) return false;
  // Compare digests so the comparison takes the same time whatever the lengths.
  const h = (s: string) => createHmac('sha256', 'pw').update(s).digest('hex');
  return safeEqual(h(attempt), h(real));
}

export function startSession(cookies: AstroCookies): void {
  const expires = Date.now() + DAYS * 864e5;
  cookies.set(COOKIE, `${expires}.${sign(String(expires))}`, {
    httpOnly: true,
    secure: import.meta.env.PROD,
    sameSite: 'lax',
    path: '/',
    maxAge: DAYS * 86400,
  });
}

export function endSession(cookies: AstroCookies): void {
  cookies.delete(COOKIE, { path: '/' });
}

export function isSignedIn(cookies: AstroCookies): boolean {
  const value = cookies.get(COOKIE)?.value;
  if (!value) return false;
  const [expires, signature] = value.split('.');
  if (!expires || !signature || Number(expires) < Date.now()) return false;
  try {
    return safeEqual(signature, sign(expires));
  } catch {
    return false;
  }
}
