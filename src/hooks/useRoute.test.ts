import { parseRoute, personSearchHref } from './useRoute';

it('parses routes', () => {
  expect(parseRoute('#/movie/27205')).toMatchObject({ name: 'movie', id: 27205 });
  expect(parseRoute('#/profile').name).toBe('profile');
  expect(parseRoute('').name).toBe('favorites');
  expect(parseRoute('#/nonsense').name).toBe('favorites');
  const r = parseRoute(personSearchHref('actor', 'Tom Hardy'));
  expect(r.name).toBe('discover');
  expect(r.params.get('actor')).toBe('Tom Hardy');
});
