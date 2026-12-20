import { authErrorMessage, normalizeUsername, USERNAME_PATTERN } from './users';

vi.mock('./firebase', () => ({ auth: {}, db: {} }));

it('normalizes usernames', () => {
  expect(normalizeUsername('  Mateo_V ')).toBe('mateo_v');
  expect(USERNAME_PATTERN.test('mateo_v')).toBe(true);
  expect(USERNAME_PATTERN.test('mv')).toBe(false);
  expect(USERNAME_PATTERN.test('mateo.v')).toBe(false);
});

it('turns auth error codes into sentences', () => {
  expect(authErrorMessage({ code: 'auth/invalid-credential' })).toBe('Wrong email or password.');
  expect(authErrorMessage(new Error('Boom'))).toBe('Boom');
  expect(authErrorMessage(null)).toBe('Something went wrong.');
});
