import { getApiBase } from './apiBase';
import { auth } from './firebase';
import type { SankalpaRecord } from '../store/sankalpaStore';

function apiUrl(path: string): string {
  const base = getApiBase();
  return base ? `${base}${path.startsWith('/') ? path : `/${path}`}` : path;
}

async function getFirebaseIdToken(): Promise<string | null> {
  try {
    const user = auth?.currentUser;
    if (!user) return null;
    return await user.getIdToken();
  } catch {
    return null;
  }
}

export async function loadRemoteSankalpa(): Promise<SankalpaRecord | null> {
  const token = await getFirebaseIdToken();
  if (!token) return null;
  try {
    const res = await fetch(apiUrl('/api/user/sankalpa'), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { sankalpa?: SankalpaRecord | null };
    return data?.sankalpa && typeof data.sankalpa === 'object' ? data.sankalpa : null;
  } catch {
    return null;
  }
}

export async function saveRemoteSankalpa(sankalpa: SankalpaRecord | null): Promise<void> {
  const token = await getFirebaseIdToken();
  if (!token) return;
  try {
    await fetch(apiUrl('/api/user/sankalpa'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sankalpa }),
    });
  } catch {
    /* local cache still holds the vow */
  }
}
