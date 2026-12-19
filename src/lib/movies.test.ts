import { parseMovies } from './movies';

describe('parseMovies', () => {
  it('returns an empty list for an empty database', () => {
    expect(parseMovies(null)).toEqual([]);
  });

  it('turns Firebase push ids into movie ids and fills gaps', () => {
    expect(parseMovies({ abc: { title: 'Heat', releaseDate: '1995-12-15' }, def: {} })).toEqual([
      { id: 'abc', title: 'Heat', releaseDate: '1995-12-15', openingText: '' },
      { id: 'def', title: 'Untitled', releaseDate: '', openingText: '' },
    ]);
  });
});
