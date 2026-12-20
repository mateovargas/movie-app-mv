/** Client for our movie API (see api/), which wraps TMDB and keeps its token secret. */

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8787').replace(/\/$/, '');
const IMAGES = 'https://image.tmdb.org/t/p';

export const REGION = (import.meta.env.VITE_REGION || 'US').toUpperCase();

/** Full image links at TMDB's standard widths: small 185px, medium 342px, large 780px. */
export interface ImageUrls {
  small: string;
  medium: string;
  large: string;
  original: string;
}

export interface PosterImage {
  urls: ImageUrls;
  width: number;
  height: number;
  language: string | null;
  rating: number;
}

export interface Movie {
  id: number;
  title: string;
  year: number | null;
  releaseDate: string | null;
  overview: string;
  posterPath: string | null;
  poster: ImageUrls | null;
  genreIds: number[];
  rating: number | null;
}

export interface Person {
  id: number;
  name: string;
  department: string | null;
  profilePath: string | null;
}

export interface Provider {
  id: number;
  name: string;
  logoPath: string | null;
}

export interface MovieDetails extends Omit<Movie, 'genreIds'> {
  backdrop: ImageUrls | null;
  tagline: string | null;
  runtime: number | null;
  imdbId: string | null;
  genres: Genre[];
  directors: Person[];
  cast: (Person & { character: string | null })[];
  watch: WatchOptions;
}

export interface WatchOptions {
  region: string;
  link: string | null;
  stream: Provider[];
  ads: Provider[];
  free: Provider[];
  rent: Provider[];
  buy: Provider[];
}

export interface Genre {
  id: number;
  name: string;
}

export interface MovieQuery {
  title?: string;
  director?: string;
  actors?: string[];
  genre?: number;
  year?: number;
  page?: number;
}

export interface MovieSearchResult {
  page: number;
  totalPages: number;
  totalResults: number;
  matched: { director?: Person; actors: Person[] };
  results: Movie[];
}

async function api<T>(path: string, params: Record<string, string | number | undefined> = {}, signal?: AbortSignal): Promise<T> {
  const url = new URL(`${API_URL}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }
  let res: Response;
  try {
    res = await fetch(url, { signal });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new Error('Couldn’t reach the movie API. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok) throw new Error(body?.error ?? `The movie API failed (HTTP ${res.status}).`);
  return body as T;
}

export function searchMovies(q: MovieQuery, signal?: AbortSignal) {
  return api<MovieSearchResult>(
    '/movies',
    {
      title: q.title?.trim(),
      director: q.director?.trim(),
      actor: q.actors?.map((a) => a.trim()).filter(Boolean).join(','),
      genre: q.genre,
      year: q.year,
      page: q.page,
    },
    signal,
  );
}

export function getMovie(id: number | string, signal?: AbortSignal) {
  return api<MovieDetails>(`/movies/${id}`, { region: REGION }, signal);
}

/** Just where a film can be watched, for lists of movies. */
export function getWatch(id: number | string, signal?: AbortSignal) {
  return api<WatchOptions>(`/movies/${id}/watch`, { region: REGION }, signal);
}

/** Every poster for a film, best rated first; English and textless unless other languages are given. */
export function listPosters(id: number | string, languages: string[] = ['en'], signal?: AbortSignal) {
  return api<PosterImage[]>(`/movies/${id}/posters`, { language: languages.join(',') }, signal);
}

export function listGenres(signal?: AbortSignal) {
  return api<Genre[]>('/genres', {}, signal);
}

export function listProviders(signal?: AbortSignal) {
  return api<Provider[]>('/providers', { region: REGION }, signal);
}

export function imageUrl(path: string | null | undefined, size: 'w92' | 'w185' | 'w342' | 'w780' = 'w185') {
  return path ? `${IMAGES}/${size}${path}` : undefined;
}
