import type {
  Paged,
  Tmdb,
  TmdbCrewCredit,
  TmdbMovie,
  TmdbMovieDetails,
  TmdbPerson,
  TmdbProvider,
  TmdbWatchOptions,
} from './tmdb';
import { HttpError } from './tmdb';

/* ---------- What the API returns ---------- */

const IMAGES = 'https://image.tmdb.org/t/p';

/** Ready-to-use image links. TMDB serves each image at fixed widths. */
export interface PosterUrls {
  small: string; // 185px wide: lists and grids
  medium: string; // 342px
  large: string; // 780px: detail pages, retina grids
  original: string; // full resolution, often 2000px+
}

export interface BackdropUrls {
  small: string; // 300px
  medium: string; // 780px
  large: string; // 1280px
  original: string;
}

export interface PosterImage {
  urls: PosterUrls;
  width: number;
  height: number;
  /** ISO 639-1 language of any text on the poster; null for textless art. */
  language: string | null;
  rating: number;
}

export function posterUrls(path: string | null | undefined): PosterUrls | null {
  if (!path) return null;
  return { small: `${IMAGES}/w185${path}`, medium: `${IMAGES}/w342${path}`, large: `${IMAGES}/w780${path}`, original: `${IMAGES}/original${path}` };
}

export function backdropUrls(path: string | null | undefined): BackdropUrls | null {
  if (!path) return null;
  return { small: `${IMAGES}/w300${path}`, medium: `${IMAGES}/w780${path}`, large: `${IMAGES}/w1280${path}`, original: `${IMAGES}/original${path}` };
}

export interface Movie {
  id: number;
  title: string;
  year: number | null;
  releaseDate: string | null;
  overview: string;
  /** TMDB's image path, e.g. "/abc.jpg". Prefer `poster` for ready-made links. */
  posterPath: string | null;
  poster: PosterUrls | null;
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

export interface WatchOptions {
  region: string;
  /** TMDB's page listing every option, with links out to each service. */
  link: string | null;
  /** Included with a subscription (Netflix, Max…). */
  stream: Provider[];
  /** Free with ads (Tubi, Pluto TV…). */
  ads: Provider[];
  /** Free outright, often with a library card (Kanopy, Hoopla…). */
  free: Provider[];
  rent: Provider[];
  buy: Provider[];
}

export interface MovieDetails extends Omit<Movie, 'genreIds'> {
  /** The wide still shown behind a film's title on TMDB. */
  backdrop: BackdropUrls | null;
  tagline: string | null;
  runtime: number | null;
  imdbId: string | null;
  genres: { id: number; name: string }[];
  directors: Person[];
  cast: (Person & { character: string | null })[];
  watch: WatchOptions;
}

export interface MovieSearch {
  title?: string;
  director?: string;
  actors: string[];
  genre?: number;
  year?: number;
  page: number;
}

export interface MovieSearchResult {
  page: number;
  totalPages: number;
  totalResults: number;
  /** The people the name filters were matched to, so the UI can say "Films directed by …". */
  matched: { director?: Person; actors: Person[] };
  results: Movie[];
}

/* ---------- Mapping ---------- */

export function toMovie(m: TmdbMovie): Movie {
  return {
    id: m.id,
    title: m.title,
    year: m.release_date ? Number(m.release_date.slice(0, 4)) : null,
    releaseDate: m.release_date || null,
    overview: m.overview ?? '',
    posterPath: m.poster_path ?? null,
    poster: posterUrls(m.poster_path),
    genreIds: m.genre_ids ?? [],
    rating: m.vote_count ? Math.round((m.vote_average ?? 0) * 10) / 10 : null,
  };
}

function toPerson(p: TmdbPerson): Person {
  return { id: p.id, name: p.name, department: p.known_for_department ?? null, profilePath: p.profile_path ?? null };
}

function toProvider(p: TmdbProvider): Provider {
  return { id: p.provider_id, name: p.provider_name, logoPath: p.logo_path ?? null };
}

function toWatch(w: TmdbWatchOptions | undefined, region: string): WatchOptions {
  return {
    region,
    link: w?.link ?? null,
    stream: (w?.flatrate ?? []).map(toProvider),
    ads: (w?.ads ?? []).map(toProvider),
    free: (w?.free ?? []).map(toProvider),
    rent: (w?.rent ?? []).map(toProvider),
    buy: (w?.buy ?? []).map(toProvider),
  };
}

/** Case- and accent-insensitive, so "amelie" finds "Amélie". */
function fold(s: string) {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/* ---------- Search ---------- */

const PAGE_SIZE = 20;

/**
 * Finds the person a name most likely means. TMDB ranks by popularity; prefer someone
 * known for the role we're looking for, so "Ben Affleck" as director doesn't pick an actor namesake.
 */
async function findPerson(tmdb: Tmdb, name: string, department: 'Directing' | 'Acting') {
  const { results } = await tmdb<Paged<TmdbPerson>>('/search/person', { query: name, include_adult: 'false' });
  const person = results.find((p) => p.known_for_department === department) ?? results[0];
  if (!person) throw new HttpError(404, `No one called “${name}” was found.`);
  return person;
}

async function filmsDirectedBy(tmdb: Tmdb, personId: number) {
  const { crew } = await tmdb<{ crew: TmdbCrewCredit[] }>(`/person/${personId}/movie_credits`);
  return crew.filter((c) => c.job === 'Director');
}

async function filmsStarring(tmdb: Tmdb, personId: number) {
  const { cast } = await tmdb<{ cast: TmdbMovie[] }>(`/person/${personId}/movie_credits`);
  return cast;
}

/**
 * Searches by any mix of title, director, actors, genre and year.
 *
 * - With people: intersect their filmographies, then filter by the rest locally.
 * - With a title only: TMDB's text search.
 * - With only genre/year: TMDB's discover endpoint, most popular first.
 */
export async function searchMovies(tmdb: Tmdb, q: MovieSearch): Promise<MovieSearchResult> {
  const title = q.title?.trim();
  const director = q.director?.trim();
  const actors = q.actors.map((a) => a.trim()).filter(Boolean);

  if (!title && !director && actors.length === 0 && q.genre === undefined && q.year === undefined) {
    throw new HttpError(400, 'Give at least one of: title, director, actor, genre, year.');
  }

  if (director || actors.length > 0) {
    const [directorPerson, ...actorPeople] = await Promise.all([
      director ? findPerson(tmdb, director, 'Directing') : undefined,
      ...actors.map((a) => findPerson(tmdb, a, 'Acting')),
    ]);
    const filmographies = await Promise.all([
      ...(directorPerson ? [filmsDirectedBy(tmdb, directorPerson.id)] : []),
      ...actorPeople.map((p) => filmsStarring(tmdb, p!.id)),
    ]);

    // Movies in every filmography; a person can appear twice in one (e.g. co-directing), so dedupe.
    const [first, ...rest] = filmographies;
    const restIds = rest.map((films) => new Set(films.map((f) => f.id)));
    const byId = new Map<number, TmdbMovie>();
    for (const film of first ?? []) {
      if (restIds.every((ids) => ids.has(film.id))) byId.set(film.id, film);
    }

    const needle = title ? fold(title) : null;
    const matches = [...byId.values()]
      .filter((m) => !needle || fold(m.title).includes(needle) || fold(m.original_title ?? '').includes(needle))
      .filter((m) => q.genre === undefined || m.genre_ids?.includes(q.genre))
      .filter((m) => q.year === undefined || m.release_date?.startsWith(String(q.year)))
      .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));

    const totalPages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
    return {
      page: q.page,
      totalPages,
      totalResults: matches.length,
      matched: {
        ...(directorPerson && { director: toPerson(directorPerson) }),
        actors: actorPeople.map((p) => toPerson(p!)),
      },
      results: matches.slice((q.page - 1) * PAGE_SIZE, q.page * PAGE_SIZE).map(toMovie),
    };
  }

  const data = title
    ? await tmdb<Paged<TmdbMovie>>('/search/movie', {
        query: title,
        primary_release_year: q.year,
        include_adult: 'false',
        page: q.page,
      })
    : await tmdb<Paged<TmdbMovie>>('/discover/movie', {
        with_genres: q.genre,
        primary_release_year: q.year,
        sort_by: 'popularity.desc',
        include_adult: 'false',
        page: q.page,
      });

  // Text search can't filter by genre upstream, so filter this page.
  const results = title && q.genre !== undefined ? data.results.filter((m) => m.genre_ids?.includes(q.genre!)) : data.results;

  return {
    page: data.page,
    // TMDB serves at most 500 pages.
    totalPages: Math.min(data.total_pages, 500),
    totalResults: data.total_results,
    matched: { actors: [] },
    results: results.map(toMovie),
  };
}

/* ---------- Details, genres, providers ---------- */

export async function getMovie(tmdb: Tmdb, id: number, region: string): Promise<MovieDetails> {
  // One upstream call: details, credits and streaming options together.
  const m = await tmdb<TmdbMovieDetails>(`/movie/${id}`, { append_to_response: 'credits,watch/providers' });
  const { genreIds: _unused, ...base } = toMovie({ ...m, genre_ids: [] });
  return {
    ...base,
    backdrop: backdropUrls(m.backdrop_path),
    tagline: m.tagline || null,
    runtime: m.runtime ?? null,
    imdbId: m.imdb_id ?? null,
    genres: m.genres,
    directors: (m.credits?.crew ?? []).filter((c) => c.job === 'Director').map(toPerson),
    cast: (m.credits?.cast ?? [])
      .sort((a, b) => a.order - b.order)
      .slice(0, 12)
      .map((c) => ({ ...toPerson(c), character: c.character || null })),
    watch: toWatch(m['watch/providers']?.results[region], region),
  };
}

/** Just where a film can be watched: lighter than full details, for lists of movies. */
export async function getWatch(tmdb: Tmdb, id: number, region: string): Promise<WatchOptions> {
  const { results } = await tmdb<{ results: Record<string, TmdbWatchOptions> }>(`/movie/${id}/watch/providers`);
  return toWatch(results[region], region);
}

/**
 * Every poster TMDB has for a film, best rated first. By default, English posters and
 * textless ones; pass other languages (ISO 639-1) to include their versions.
 */
export async function listPosters(tmdb: Tmdb, id: number, languages: string[]): Promise<PosterImage[]> {
  const { posters } = await tmdb<{
    posters: { file_path: string; width: number; height: number; iso_639_1: string | null; vote_average: number }[];
  }>(`/movie/${id}/images`, { include_image_language: [...languages, 'null'].join(',') });
  return posters
    .sort((a, b) => b.vote_average - a.vote_average)
    .map((p) => ({
      urls: posterUrls(p.file_path)!,
      width: p.width,
      height: p.height,
      language: p.iso_639_1,
      rating: Math.round(p.vote_average * 10) / 10,
    }));
}

export async function listGenres(tmdb: Tmdb) {
  const { genres } = await tmdb<{ genres: { id: number; name: string }[] }>('/genre/movie/list');
  return genres;
}

export async function listProviders(tmdb: Tmdb, region: string): Promise<Provider[]> {
  const { results } = await tmdb<{ results: TmdbProvider[] }>('/watch/providers/movie', { watch_region: region });
  return results
    .sort((a, b) => (a.display_priority ?? 999) - (b.display_priority ?? 999))
    .map(toProvider);
}
