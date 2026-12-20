/**
 * Movie API: a small layer over TMDB that keeps the TMDB token secret and adds
 * search by director and actors. Runs as a Cloudflare Worker.
 *
 *   GET /movies?title=&director=&actor=&actor=&genre=&year=&page=
 *   GET /movies/:id?region=US
 *   GET /movies/:id/watch?region=US
 *   GET /movies/:id/posters?language=en
 *   GET /genres
 *   GET /providers?region=US
 */
import { getMovie, getWatch, listGenres, listPosters, listProviders, searchMovies } from './movies';
import { createTmdb, HttpError, type Tmdb } from './tmdb';

export interface Env {
  TMDB_TOKEN: string;
  ALLOWED_ORIGINS?: string;
  DEFAULT_REGION?: string;
  /** Only for testing against a fake TMDB. */
  TMDB_API_BASE?: string;
}

function intParam(params: URLSearchParams, name: string, { min, max }: { min: number; max: number }) {
  const raw = params.get(name);
  if (raw === null || raw === '') return undefined;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, `“${name}” must be a whole number from ${min} to ${max}.`);
  return n;
}

function regionParam(params: URLSearchParams, env: Env) {
  const region = (params.get('region') || env.DEFAULT_REGION || 'US').toUpperCase();
  if (!/^[A-Z]{2}$/.test(region)) throw new HttpError(400, '“region” must be a two-letter country code.');
  return region;
}

async function route(url: URL, tmdb: Tmdb, env: Env): Promise<unknown> {
  const params = url.searchParams;
  const path = url.pathname.replace(/\/+$/, '') || '/';

  if (path === '/movies') {
    return searchMovies(tmdb, {
      title: params.get('title') ?? undefined,
      director: params.get('director') ?? undefined,
      // ?actor=a&actor=b or ?actor=a,b
      actors: params.getAll('actor').flatMap((a) => a.split(',')).slice(0, 5),
      genre: intParam(params, 'genre', { min: 1, max: 1_000_000 }),
      year: intParam(params, 'year', { min: 1870, max: 2100 }),
      page: intParam(params, 'page', { min: 1, max: 500 }) ?? 1,
    });
  }
  const movie = path.match(/^\/movies\/(\d+)$/);
  if (movie) return getMovie(tmdb, Number(movie[1]), regionParam(params, env));
  const watch = path.match(/^\/movies\/(\d+)\/watch$/);
  if (watch) return getWatch(tmdb, Number(watch[1]), regionParam(params, env));
  const posters = path.match(/^\/movies\/(\d+)\/posters$/);
  if (posters) {
    const languages = (params.get('language') || 'en').toLowerCase().split(',').map((l) => l.trim());
    if (!languages.every((l) => /^[a-z]{2}$/.test(l))) throw new HttpError(400, '“language” must be two-letter codes, e.g. en or en,es.');
    return listPosters(tmdb, Number(posters[1]), languages.slice(0, 5));
  }
  if (path === '/genres') return listGenres(tmdb);
  if (path === '/providers') return listProviders(tmdb, regionParam(params, env));
  if (path === '/') return { name: 'movie-app-mv-api', endpoints: ['/movies', '/movies/:id', '/movies/:id/watch', '/movies/:id/posters', '/genres', '/providers'] };

  throw new HttpError(404, 'Not found.');
}

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin');
  const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((o) => o.trim());
  if (!origin || !allowed.includes(origin)) return {};
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, OPTIONS', Vary: 'Origin' };
}

export async function handle(request: Request, env: Env, fetcher: typeof fetch = fetch): Promise<Response> {
  const cors = corsHeaders(request, env);
  const json = (body: unknown, status: number, extra: Record<string, string> = {}) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors, ...extra },
    });

  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Max-Age': '86400' } });
  if (request.method !== 'GET') return json({ error: 'Only GET is supported.' }, 405, { Allow: 'GET, OPTIONS' });
  if (!env.TMDB_TOKEN) return json({ error: 'The API isn’t configured: TMDB_TOKEN is missing.' }, 500);

  try {
    const body = await route(new URL(request.url), createTmdb(env.TMDB_TOKEN, fetcher, env.TMDB_API_BASE), env);
    return json(body, 200, { 'Cache-Control': 'public, max-age=3600' });
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'Something went wrong.' }, 500);
  }
}

export default {
  fetch: (request, env) => handle(request, env),
} satisfies ExportedHandler<Env>;
