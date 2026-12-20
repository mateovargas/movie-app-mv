import { getMovie, imageUrl, searchMovies } from './api';

const respond = (body: unknown, status = 200) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(body), { status }));

afterEach(() => vi.restoreAllMocks());

describe('movie API client', () => {
  it('sends search filters as query parameters, skipping empty ones', async () => {
    const fetch = respond({ page: 1, totalPages: 1, totalResults: 0, matched: { actors: [] }, results: [] });
    await searchMovies({ title: ' ', director: 'Christopher Nolan', actors: ['Leonardo DiCaprio', ' ', 'Tom Hardy'], year: 2010 });
    const url = new URL(String(fetch.mock.calls[0]![0]));
    expect(url.pathname).toBe('/movies');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      director: 'Christopher Nolan',
      actor: 'Leonardo DiCaprio,Tom Hardy',
      year: '2010',
    });
  });

  it('asks for the configured region', async () => {
    const fetch = respond({});
    await getMovie(27205);
    expect(String(fetch.mock.calls[0]![0])).toMatch(/\/movies\/27205\?region=US$/);
  });

  it('surfaces the API’s error message', async () => {
    respond({ error: 'No one called “x” was found.' }, 404);
    await expect(searchMovies({ actors: ['x'] })).rejects.toThrow('No one called “x” was found.');
    vi.restoreAllMocks();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(searchMovies({ title: 'x' })).rejects.toThrow('Couldn’t reach the movie API');
  });

  it('builds image URLs', () => {
    expect(imageUrl('/a.jpg', 'w92')).toBe('https://image.tmdb.org/t/p/w92/a.jpg');
    expect(imageUrl(null)).toBeUndefined();
  });
});
