import type { AuthSession } from '../types/api';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export const ADMIN_TOKEN_KEY = 'iti_admin_session';
export const PARTICIPANT_TOKEN_KEY = 'iti_participant_session';

export function getSession(type: 'ADMIN' | 'PARTICIPANT'): AuthSession | null {
  try {
    const raw = localStorage.getItem(type === 'ADMIN' ? ADMIN_TOKEN_KEY : PARTICIPANT_TOKEN_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession) {
  const key = session.principalType === 'ADMIN' ? ADMIN_TOKEN_KEY : PARTICIPANT_TOKEN_KEY;
  localStorage.setItem(key, JSON.stringify(session));
}

export function clearSession(type: 'ADMIN' | 'PARTICIPANT') {
  localStorage.removeItem(type === 'ADMIN' ? ADMIN_TOKEN_KEY : PARTICIPANT_TOKEN_KEY);
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { authType?: 'ADMIN' | 'PARTICIPANT' } = {}
): Promise<T> {
  const { authType, headers, ...rest } = options;
  const finalHeaders: Record<string, string> = {
    ...(rest.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(headers as Record<string, string>),
  };

  if (authType) {
    const session = getSession(authType);
    if (session?.token) {
      finalHeaders['Authorization'] = `Bearer ${session.token}`;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: finalHeaders,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      message = err.message || message;
      if (err.details && typeof err.details === 'object') {
        const firstErr = Object.values(err.details)[0];
        if (firstErr) message = `${message} (${firstErr})`;
      }
    } catch {
      // ignore parse failure
    }
    throw new Error(message);
  }

  if (res.status === 204) return undefined as T;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    return (await res.json()) as T;
  }
  return (await res.blob()) as unknown as T;
}

export async function downloadFile(
  path: string,
  filename: string,
  authType: 'ADMIN' | 'PARTICIPANT'
) {
  const session = getSession(authType);
  const res = await fetch(`${API_BASE}${path}`, {
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
  });
  if (!res.ok) {
    throw new Error('Failed to download file.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function subscribeToCmsUpdates(slug: string, onUpdate: () => void): () => void {
  const source = new EventSource(`${API_BASE}/public/events/${encodeURIComponent(slug || 'default')}/stream`);
  source.addEventListener('cms-updated', () => {
    onUpdate();
  });
  source.onerror = () => {
    // EventSource auto-reconnects seamlessly
  };
  return () => source.close();
}
