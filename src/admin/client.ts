/** Small browser helpers shared by the admin pages. */

export async function api(url: string, init: RequestInit & { json?: unknown } = {}): Promise<any> {
  const { json, ...rest } = init;
  const headers = new Headers(rest.headers);
  headers.set('x-admin', '1');
  if (json !== undefined) headers.set('content-type', 'application/json');
  let res: Response;
  try {
    res = await fetch(url, { ...rest, headers, body: json !== undefined ? JSON.stringify(json) : rest.body });
  } catch {
    toast('Could not reach the server. Check your connection and try again.', 'error');
    throw new Error('network');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    toast(body.error ?? `Something went wrong (${res.status})`, 'error');
    throw Object.assign(new Error(body.error ?? res.statusText), { body });
  }
  return body;
}

let timer: number | undefined;
export function toast(message: string, kind: 'ok' | 'error' = 'ok') {
  const el = document.querySelector<HTMLElement>('.toast');
  if (!el) return;
  el.textContent = message;
  el.dataset.kind = kind;
  el.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => (el.hidden = true), kind === 'error' ? 8000 : 4000);
}

/** A toast to show on the next page, after a save redirects. */
export function toastNext(message: string) {
  sessionStorage.setItem('admin-toast', message);
}

const pending = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('admin-toast');
if (pending) {
  sessionStorage.removeItem('admin-toast');
  queueMicrotask(() => toast(pending));
}
