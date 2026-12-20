import { handle, type Env } from './index';

const env: Env = { TMDB_TOKEN: 'secret', ALLOWED_ORIGINS: 'https://mateovargas.github.io', DEFAULT_REGION: 'US' };

const film = (id: number, title: string, year: number, extra: object = {}) => ({
  id, title, release_date: `${year}-01-01`, overview: '', poster_path: `/${id}.jpg`, genre_ids: [18], popularity: id, vote_average: 8, vote_count: 10, ...extra,
});

// A pretend TMDB: Nolan directed Inception and Interstellar; DiCaprio starred in Inception and Titanic.
const TMDB: Record<string, unknown> = {
  '/search/person?query=christopher+nolan&include_adult=false': { results: [
    { id: 99, name: 'Christopher Nolan', known_for_department: 'Acting' }, // a namesake actor ranks first
    { id: 525, name: 'Christopher Nolan', known_for_department: 'Directing' },
  ] },
  '/search/person?query=leonardo+dicaprio&include_adult=false': { results: [{ id: 6193, name: 'Leonardo DiCaprio', known_for_department: 'Acting' }] },
  '/search/person?query=michael+caine&include_adult=false': { results: [{ id: 3895, name: 'Michael Caine', known_for_department: 'Acting' }] },
  '/search/person?query=nobody+at+all&include_adult=false': { results: [] },
  '/person/525/movie_credits': { cast: [], crew: [
    { ...film(27205, 'Inception', 2010, { genre_ids: [28, 878] }), job: 'Director' },
    { ...film(27205, 'Inception', 2010, { genre_ids: [28, 878] }), job: 'Writer' },
    { ...film(157336, 'Interstellar', 2014, { genre_ids: [12, 878] }), job: 'Director' },
    { ...film(1, 'Some Documentary', 2005), job: 'Producer' },
  ] },
  '/person/6193/movie_credits': { cast: [film(27205, 'Inception', 2010, { genre_ids: [28, 878] }), film(597, 'Titanic', 1997)], crew: [] },
  '/person/3895/movie_credits': { cast: [film(157336, 'Interstellar', 2014), film(27205, 'Inception', 2010, { genre_ids: [28, 878] })], crew: [] },
  '/search/movie?query=amelie&include_adult=false&page=1': { page: 1, total_pages: 1, total_results: 1, results: [film(194, 'Amélie', 2001, { genre_ids: [35] })] },
  '/discover/movie?with_genres=35&primary_release_year=2001&sort_by=popularity.desc&include_adult=false&page=2': { page: 2, total_pages: 900, total_results: 18000, results: [film(194, 'Amélie', 2001)] },
  '/movie/27205?append_to_response=credits%2Cwatch%2Fproviders': {
    ...film(27205, 'Inception', 2010), backdrop_path: '/bg.jpg', runtime: 148, tagline: 'Your mind is the scene of the crime.', imdb_id: 'tt1375666',
    genres: [{ id: 28, name: 'Action' }],
    credits: {
      cast: [{ id: 2, name: 'Joseph Gordon-Levitt', character: 'Arthur', order: 1 }, { id: 6193, name: 'Leonardo DiCaprio', character: 'Cobb', order: 0 }],
      crew: [{ id: 525, name: 'Christopher Nolan', job: 'Director' }, { id: 7, name: 'Hans Zimmer', job: 'Original Music Composer' }],
    },
    'watch/providers': { results: {
      US: { link: 'https://tmdb.org/watch', flatrate: [{ provider_id: 8, provider_name: 'Netflix', logo_path: '/n.jpg' }], rent: [] },
      GB: { flatrate: [{ provider_id: 9, provider_name: 'Prime Video' }] },
    } },
  },
  '/movie/27205/images?include_image_language=en%2Cnull': { posters: [
    { file_path: '/en.jpg', width: 2000, height: 3000, iso_639_1: 'en', vote_average: 5.2 },
    { file_path: '/textless.jpg', width: 1400, height: 2100, iso_639_1: null, vote_average: 5.6 },
  ] },
  '/movie/27205/images?include_image_language=es%2Cfr%2Cnull': { posters: [] },
  '/movie/155/images?include_image_language=en%2Cnull': { posters: [] },
  '/movie/597/watch/providers': { results: {
    US: {
      link: 'https://tmdb.org/597/watch',
      flatrate: [{ provider_id: 337, provider_name: 'Disney Plus', logo_path: '/d.jpg' }],
      ads: [{ provider_id: 73, provider_name: 'Tubi TV', logo_path: '/t.jpg' }],
      free: [{ provider_id: 191, provider_name: 'Kanopy', logo_path: '/k.jpg' }],
      rent: [{ provider_id: 2, provider_name: 'Apple TV', logo_path: '/a.jpg' }],
      buy: [{ provider_id: 2, provider_name: 'Apple TV', logo_path: '/a.jpg' }],
    },
  } },
  '/genre/movie/list': { genres: [{ id: 28, name: 'Action' }] },
  '/watch/providers/movie?watch_region=US': { results: [
    { provider_id: 9, provider_name: 'Prime Video', display_priority: 2 },
    { provider_id: 8, provider_name: 'Netflix', logo_path: '/n.jpg', display_priority: 1 },
  ] },
};

const calls: string[] = [];
const fakeFetch = (async (input: URL | RequestInfo, init?: RequestInit) => {
  const url = new URL(String(input));
  expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer secret');
  const key = url.pathname.replace('/3', '') + url.search;
  calls.push(key);
  if (url.pathname === '/3/movie/1') return new Response('{}', { status: 404 });
  const body = TMDB[key];
  return body ? Response.json(body) : new Response(`unexpected ${key}`, { status: 500 });
}) as typeof fetch;

async function get(path: string, headers: Record<string, string> = {}) {
  const res = await handle(new Request(`https://api.test${path}`, { headers }), env, fakeFetch);
  return { status: res.status, headers: res.headers, body: (await res.json()) as any };
}

beforeEach(() => (calls.length = 0));

describe('GET /movies', () => {
  it('finds films by director, picking the person known for directing', async () => {
    const { status, body } = await get('/movies?director=christopher%20nolan');
    expect(status).toBe(200);
    expect(body.matched.director).toMatchObject({ id: 525, name: 'Christopher Nolan' });
    // Only "Director" credits, each film once, most popular first.
    expect(body.results.map((m: any) => m.title)).toEqual(['Interstellar', 'Inception']);
    expect(body.results[0]).toEqual({
      id: 157336, title: 'Interstellar', year: 2014, releaseDate: '2014-01-01', overview: '',
      posterPath: '/157336.jpg',
      poster: {
        small: 'https://image.tmdb.org/t/p/w185/157336.jpg',
        medium: 'https://image.tmdb.org/t/p/w342/157336.jpg',
        large: 'https://image.tmdb.org/t/p/w780/157336.jpg',
        original: 'https://image.tmdb.org/t/p/original/157336.jpg',
      },
      genreIds: [12, 878], rating: 8,
    });
  });

  it('finds films a director and an actor made together', async () => {
    const { body } = await get('/movies?director=christopher+nolan&actor=leonardo+dicaprio');
    expect(body.results.map((m: any) => m.title)).toEqual(['Inception']);
    expect(body.matched.actors.map((a: any) => a.name)).toEqual(['Leonardo DiCaprio']);
  });

  it('finds films with several actors together (repeated or comma-separated)', async () => {
    for (const q of ['actor=leonardo+dicaprio&actor=michael+caine', 'actor=leonardo+dicaprio,michael+caine']) {
      const { body } = await get(`/movies?${q}`);
      expect(body.results.map((m: any) => m.title)).toEqual(['Inception']);
    }
  });

  it('filters a filmography by title, genre and year', async () => {
    expect((await get('/movies?actor=leonardo+dicaprio&title=TITAN')).body.results.map((m: any) => m.id)).toEqual([597]);
    expect((await get('/movies?actor=leonardo+dicaprio&genre=878')).body.results.map((m: any) => m.id)).toEqual([27205]);
    expect((await get('/movies?actor=leonardo+dicaprio&year=1997')).body.totalResults).toBe(1);
  });

  it('searches by title, ignoring accents', async () => {
    const { body } = await get('/movies?title=amelie');
    expect(body.results[0].title).toBe('Amélie');
    expect(body.matched).toEqual({ actors: [] });
  });

  it('browses by genre and year, capped at TMDB’s 500 pages', async () => {
    const { body } = await get('/movies?genre=35&year=2001&page=2');
    expect(body).toMatchObject({ page: 2, totalPages: 500, totalResults: 18000 });
  });

  it('rejects bad or missing input', async () => {
    expect((await get('/movies')).status).toBe(400);
    expect((await get('/movies?year=nineteen')).body.error).toMatch('year');
    expect((await get('/movies?title=x&page=0')).status).toBe(400);
  });

  it('says when a person can’t be found', async () => {
    const { status, body } = await get('/movies?actor=nobody+at+all');
    expect(status).toBe(404);
    expect(body.error).toContain('nobody at all');
  });
});

describe('GET /movies/:id', () => {
  it('returns details, directors, ordered cast and the region’s streaming options', async () => {
    const { body } = await get('/movies/27205');
    expect(calls).toHaveLength(1);
    expect(body).toMatchObject({
      title: 'Inception', runtime: 148, imdbId: 'tt1375666',
      directors: [{ id: 525, name: 'Christopher Nolan' }],
      watch: { region: 'US', link: 'https://tmdb.org/watch', stream: [{ id: 8, name: 'Netflix', logoPath: '/n.jpg' }], ads: [], free: [], rent: [], buy: [] },
    });
    expect(body.cast.map((c: any) => c.character)).toEqual(['Cobb', 'Arthur']);
    expect(body.poster.large).toBe('https://image.tmdb.org/t/p/w780/27205.jpg');
    expect(body.backdrop.large).toBe('https://image.tmdb.org/t/p/w1280/bg.jpg');
    expect(body).not.toHaveProperty('genreIds');
  });

  it('uses the requested region', async () => {
    expect((await get('/movies/27205?region=gb')).body.watch.stream[0].name).toBe('Prime Video');
    expect((await get('/movies/27205?region=usa')).status).toBe(400);
  });

  it('explains when TMDB is unreachable or rate limiting', async () => {
    const down = (() => Promise.reject(new TypeError('network'))) as unknown as typeof fetch;
    const res = await handle(new Request('https://api.test/genres'), env, down);
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: 'Couldn’t reach TMDB. Try again shortly.' });
    const limited = (async () => new Response('', { status: 429 })) as unknown as typeof fetch;
    expect((await handle(new Request('https://api.test/genres'), env, limited)).status).toBe(503);
  });

  it('passes on 404s', async () => {
    expect((await get('/movies/1')).status).toBe(404);
  });
});

describe('GET /movies/:id/watch', () => {
  it('lists every way to watch, including free and ad-supported services', async () => {
    const { status, body } = await get('/movies/597/watch');
    expect(status).toBe(200);
    expect(body).toEqual({
      region: 'US',
      link: 'https://tmdb.org/597/watch',
      stream: [{ id: 337, name: 'Disney Plus', logoPath: '/d.jpg' }],
      ads: [{ id: 73, name: 'Tubi TV', logoPath: '/t.jpg' }],
      free: [{ id: 191, name: 'Kanopy', logoPath: '/k.jpg' }],
      rent: [{ id: 2, name: 'Apple TV', logoPath: '/a.jpg' }],
      buy: [{ id: 2, name: 'Apple TV', logoPath: '/a.jpg' }],
    });
  });

  it('returns empty lists for a region with nothing', async () => {
    const { body } = await get('/movies/597/watch?region=JP');
    expect(body).toMatchObject({ region: 'JP', link: null, stream: [], ads: [], free: [] });
  });
});

describe('GET /movies/:id/posters', () => {
  it('lists every poster, best rated first, English and textless by default', async () => {
    const { body } = await get('/movies/27205/posters');
    expect(body).toEqual([
      { urls: expect.objectContaining({ original: 'https://image.tmdb.org/t/p/original/textless.jpg' }), width: 1400, height: 2100, language: null, rating: 5.6 },
      { urls: expect.objectContaining({ small: 'https://image.tmdb.org/t/p/w185/en.jpg' }), width: 2000, height: 3000, language: 'en', rating: 5.2 },
    ]);
  });

  it('takes other languages and checks them', async () => {
    expect((await get('/movies/27205/posters?language=ES,fr')).status).toBe(200);
    expect((await get('/movies/27205/posters?language=spanish')).status).toBe(400);
  });

  it('returns an empty list when there are none', async () => {
    expect((await get('/movies/155/posters')).body).toEqual([]);
  });
});

describe('other endpoints', () => {
  it('lists genres and providers', async () => {
    expect((await get('/genres')).body).toEqual([{ id: 28, name: 'Action' }]);
    expect((await get('/providers')).body.map((p: any) => p.name)).toEqual(['Netflix', 'Prime Video']);
  });

  it('404s unknown paths and refuses writes', async () => {
    expect((await get('/nope')).status).toBe(404);
    const res = await handle(new Request('https://api.test/movies', { method: 'POST' }), env, fakeFetch);
    expect(res.status).toBe(405);
  });
});

describe('CORS and config', () => {
  it('allows only listed origins', async () => {
    const ok = await get('/genres', { Origin: 'https://mateovargas.github.io' });
    expect(ok.headers.get('Access-Control-Allow-Origin')).toBe('https://mateovargas.github.io');
    const other = await get('/genres', { Origin: 'https://evil.example' });
    expect(other.headers.get('Access-Control-Allow-Origin')).toBeNull();
    const preflight = await handle(new Request('https://api.test/genres', { method: 'OPTIONS', headers: { Origin: 'https://mateovargas.github.io' } }), env);
    expect(preflight.status).toBe(204);
  });

  it('never leaks the token and explains a missing one', async () => {
    const res = await handle(new Request('https://api.test/genres'), { ...env, TMDB_TOKEN: '' }, fakeFetch);
    expect(res.status).toBe(500);
    expect(JSON.stringify(await get('/movies/27205'))).not.toContain('secret');
  });
});
