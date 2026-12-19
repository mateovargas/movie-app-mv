import { getWatchOptions, imageUrl, listProviders, searchMovies } from './tmdb';

const respond = (body: unknown, status = 200) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(body), { status }));

beforeEach(() => vi.stubEnv('VITE_TMDB_TOKEN', 'test-token'));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('tmdb', () => {
  it('searches with the bearer token', async () => {
    const fetch = respond({ results: [{ id: 1, title: 'Heat', overview: '' }] });
    expect(await searchMovies('heat')).toEqual([{ id: 1, title: 'Heat', overview: '' }]);
    const [url, init] = fetch.mock.calls[0]!;
    expect(String(url)).toBe('https://api.themoviedb.org/3/search/movie?query=heat&include_adult=false');
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer test-token');
  });

  it('picks the region’s watch options, or none', async () => {
    respond({ results: { US: { flatrate: [{ provider_id: 8, provider_name: 'Netflix' }] } } });
    expect((await getWatchOptions(1)).flatrate?.[0]?.provider_name).toBe('Netflix');
    vi.restoreAllMocks();
    respond({ results: { GB: {} } });
    expect(await getWatchOptions(1)).toEqual({});
  });

  it('sorts providers by popularity', async () => {
    respond({ results: [
      { provider_id: 2, provider_name: 'B', display_priority: 5 },
      { provider_id: 1, provider_name: 'A', display_priority: 1 },
    ] });
    expect((await listProviders()).map((p) => p.provider_name)).toEqual(['A', 'B']);
  });

  it('explains failures', async () => {
    respond({}, 401);
    await expect(searchMovies('x')).rejects.toThrow('HTTP 401');
    vi.restoreAllMocks();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(searchMovies('x')).rejects.toThrow('Couldn’t reach TMDB');
    vi.stubEnv('VITE_TMDB_TOKEN', '');
    await expect(searchMovies('x')).rejects.toThrow('VITE_TMDB_TOKEN');
  });

  it('builds image URLs', () => {
    expect(imageUrl('/a.jpg', 'w92')).toBe('https://image.tmdb.org/t/p/w92/a.jpg');
    expect(imageUrl(null)).toBeUndefined();
  });
});
