import type { ApiResponse, MapResponse } from '@/amplify/functions/shared/response';
import type { Snapshot } from '@/amplify/functions/shared/sources';

const API = process.env.NEXT_PUBLIC_RECOMMEND_URL;

export type Mode = 'live' | 'replay';

interface Query {
  mode: Mode;
  suspended: boolean;
}

/** True when no backend is configured and we compute from the recorded fixture. */
export const LOCAL = !API;

async function get<T>(params: Record<string, string>): Promise<T> {
  const res = await fetch(`${API}?${new URLSearchParams(params)}`, { cache: 'no-store' });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
  return res.json();
}

const flags = (q: Query) => ({ mode: q.mode, ...(q.suspended ? { suspended: '1' } : {}) });

// Without a deployed API, run the same shared code on the recorded snapshot.
// Loaded on demand so the fixture never ships in the normal bundle path.
async function local() {
  const [{ default: fixture }, response] = await Promise.all([
    import('@/fixtures/india-replay.json'),
    import('@/amplify/functions/shared/response'),
  ]);
  const snap = fixture as unknown as Snapshot & { note?: string };
  const opts = (q: Query) => ({
    mode: q.mode,
    suspended: q.suspended,
    note: `Local preview on recorded data${snap.note ? ` (${snap.note})` : ''}`,
  });
  return { snap, response, now: new Date(snap.fetchedAt), opts };
}

export async function fetchMap(q: Query): Promise<MapResponse> {
  if (API) return get({ view: 'map', ...flags(q) });
  const { snap, response, now, opts } = await local();
  return response.buildMapResponse(snap, now, opts(q));
}

export async function fetchNear(lat: number, lon: number, q: Query): Promise<ApiResponse> {
  if (API) return get({ lat: lat.toFixed(5), lon: lon.toFixed(5), ...flags(q) });
  const { snap, response, now, opts } = await local();
  return response.buildNearResponse(snap, lat, lon, now, opts(q));
}
