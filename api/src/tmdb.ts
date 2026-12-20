/** Raw TMDB API types and a fetch helper. https://developer.themoviedb.org/reference */

export interface TmdbMovie {
  id: number;
  title: string;
  original_title?: string;
  overview?: string;
  release_date?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  genre_ids?: number[];
  popularity?: number;
  vote_average?: number;
  vote_count?: number;
}

export interface TmdbCrewCredit extends TmdbMovie {
  job: string;
}

export interface TmdbPerson {
  id: number;
  name: string;
  known_for_department?: string;
  profile_path?: string | null;
  popularity?: number;
}

export interface TmdbProvider {
  provider_id: number;
  provider_name: string;
  logo_path?: string | null;
  display_priority?: number;
}

export interface TmdbWatchOptions {
  link?: string;
  flatrate?: TmdbProvider[];
  free?: TmdbProvider[];
  ads?: TmdbProvider[];
  rent?: TmdbProvider[];
  buy?: TmdbProvider[];
}

export interface TmdbMovieDetails extends Omit<TmdbMovie, 'genre_ids'> {
  runtime?: number | null;
  tagline?: string;
  imdb_id?: string | null;
  genres: { id: number; name: string }[];
  credits?: {
    cast: (TmdbPerson & { character?: string; order: number })[];
    crew: (TmdbPerson & { job: string })[];
  };
  'watch/providers'?: { results: Record<string, TmdbWatchOptions> };
}

export interface Paged<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

/** An error the API should pass on to the caller with this status. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export type Tmdb = <T>(path: string, params?: Record<string, string | number | undefined>) => Promise<T>;

export function createTmdb(token: string, fetcher: typeof fetch = fetch, base = 'https://api.themoviedb.org/3'): Tmdb {
  return async function tmdb<T>(path: string, params: Record<string, string | number | undefined> = {}) {
    const url = new URL(`${base.replace(/\/$/, '')}${path}`);
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
    }
    let res: Response;
    try {
      res = await fetcher(url, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        // On Cloudflare, cache TMDB's answers at the edge for an hour.
        cf: { cacheTtl: 3600, cacheEverything: true },
      } as RequestInit);
    } catch {
      throw new HttpError(502, 'Couldn’t reach TMDB. Try again shortly.');
    }
    if (res.status === 404) throw new HttpError(404, 'Not found.');
    if (res.status === 429) throw new HttpError(503, 'TMDB is rate limiting us. Try again shortly.');
    if (!res.ok) throw new HttpError(502, `TMDB request failed (HTTP ${res.status}).`);
    return res.json() as Promise<T>;
  };
}
