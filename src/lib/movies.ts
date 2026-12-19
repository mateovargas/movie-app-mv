export interface NewMovie {
  title: string;
  openingText: string;
  releaseDate: string;
}

export interface Movie extends NewMovie {
  id: string;
}

const DB_URL = (
  import.meta.env.VITE_FIREBASE_DB_URL || 'https://movie-app-mv-2f8a4-default-rtdb.firebaseio.com'
).replace(/\/$/, '');
const MOVIES_URL = `${DB_URL}/movies.json`;

/** Firebase returns `null` for an empty node, or an object keyed by push id. */
export function parseMovies(data: Record<string, Partial<NewMovie>> | null): Movie[] {
  return Object.entries(data ?? {}).map(([id, m]) => ({
    id,
    title: m.title ?? 'Untitled',
    openingText: m.openingText ?? '',
    releaseDate: m.releaseDate ?? '',
  }));
}

/** `fetch` rejects with a bare TypeError when offline or blocked; say something useful instead. */
async function request(init?: RequestInit): Promise<Response> {
  try {
    return await fetch(MOVIES_URL, init);
  } catch (e) {
    if (init?.signal?.aborted) throw e;
    throw new Error('Could not reach the movie database. Check your connection and try again.');
  }
}

export async function fetchMovies(signal?: AbortSignal): Promise<Movie[]> {
  const res = await request({ signal });
  if (!res.ok) throw new Error(`Could not load movies (HTTP ${res.status}).`);
  return parseMovies(await res.json());
}

export async function addMovie(movie: NewMovie): Promise<Movie> {
  const res = await request({
    method: 'POST',
    body: JSON.stringify(movie),
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new Error(`Could not save the movie (HTTP ${res.status}).`);
  const { name } = (await res.json()) as { name: string };
  return { id: name, ...movie };
}
