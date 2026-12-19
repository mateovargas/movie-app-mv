/** A thin client for the parts of the TMDB API this app uses. https://developer.themoviedb.org */

const API = 'https://api.themoviedb.org/3';
const IMAGES = 'https://image.tmdb.org/t/p';

export const REGION = import.meta.env.VITE_TMDB_REGION || 'US';

export interface TmdbMovie {
  id: number;
  title: string;
  overview: string;
  release_date?: string;
  poster_path?: string | null;
}

export interface TmdbProvider {
  provider_id: number;
  provider_name: string;
  logo_path?: string | null;
  display_priority?: number;
}

/** Where a movie can be watched in one country. */
export interface WatchOptions {
  link?: string;
  flatrate?: TmdbProvider[];
  rent?: TmdbProvider[];
  buy?: TmdbProvider[];
}

async function tmdb<T>(path: string, params: Record<string, string> = {}, signal?: AbortSignal): Promise<T> {
  const token = import.meta.env.VITE_TMDB_TOKEN;
  if (!token) throw new Error('TMDB isn’t set up: add VITE_TMDB_TOKEN to .env.local.');
  const url = `${API}${path}?${new URLSearchParams(params)}`;
  let res: Response;
  try {
    res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, signal });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new Error('Couldn’t reach TMDB. Check your connection and try again.');
  }
  if (!res.ok) throw new Error(`TMDB request failed (HTTP ${res.status}).`);
  return res.json() as Promise<T>;
}

export async function searchMovies(query: string, signal?: AbortSignal) {
  const data = await tmdb<{ results: TmdbMovie[] }>('/search/movie', { query, include_adult: 'false' }, signal);
  return data.results;
}

export async function getWatchOptions(movieId: number | string, signal?: AbortSignal): Promise<WatchOptions> {
  const data = await tmdb<{ results: Record<string, WatchOptions> }>(`/movie/${movieId}/watch/providers`, {}, signal);
  return data.results[REGION] ?? {};
}

/** Every streaming service TMDB knows about in the region, most popular first. */
export async function listProviders(signal?: AbortSignal) {
  const data = await tmdb<{ results: TmdbProvider[] }>('/watch/providers/movie', { watch_region: REGION }, signal);
  return data.results.sort((a, b) => (a.display_priority ?? 999) - (b.display_priority ?? 999));
}

export function imageUrl(path: string | null | undefined, size: 'w92' | 'w185' | 'w342' = 'w185') {
  return path ? `${IMAGES}/${size}${path}` : undefined;
}
