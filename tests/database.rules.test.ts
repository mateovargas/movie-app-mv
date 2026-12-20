import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { get, ref, remove, set, update } from 'firebase/database';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-movie-app',
    database: { rules: readFileSync('database.rules.json', 'utf8'), host: '127.0.0.1', port: 9000 },
  });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearDatabase());

const profile = (username: string) => ({ username, displayName: 'Ana', createdAt: 1 });
const dbAs = (uid: string) => env.authenticatedContext(uid).database();

/** Signs `uid` up as `username` the way the app does: one atomic write. */
const signUp = (uid: string, username: string) =>
  update(ref(dbAs(uid)), { [`users/${uid}`]: profile(username), [`usernames/${username}`]: uid });

describe('sign-up', () => {
  it('lets a user create their profile and claim a username together', async () => {
    await assertSucceeds(signUp('alice', 'alice'));
  });

  it('rejects a profile without a username claim', async () => {
    await assertFails(set(ref(dbAs('alice'), 'users/alice'), profile('alice')));
  });

  it('rejects claiming a username someone else has', async () => {
    await signUp('alice', 'alice');
    await assertFails(signUp('bob', 'alice'));
  });

  it('rejects badly formed usernames', async () => {
    await assertFails(signUp('alice', 'Al'));
    await assertFails(signUp('alice', 'has space'));
  });

  it('requires signing in', async () => {
    const anon = env.unauthenticatedContext().database();
    await assertFails(update(ref(anon), { 'users/x': profile('x'), 'usernames/x': 'x' }));
  });

  it('lets anyone check whether a username is free', async () => {
    await signUp('alice', 'alice');
    await assertSucceeds(get(ref(env.unauthenticatedContext().database(), 'usernames/alice')));
  });
});

describe('profiles', () => {
  beforeEach(() => signUp('alice', 'alice'));

  it('are private to their owner', async () => {
    await assertSucceeds(get(ref(dbAs('alice'), 'users/alice')));
    await assertFails(get(ref(dbAs('bob'), 'users/alice')));
    await assertFails(set(ref(dbAs('bob'), 'users/alice/displayName'), 'Hacked'));
  });

  it('allow changing the display name, within limits', async () => {
    await assertSucceeds(set(ref(dbAs('alice'), 'users/alice/displayName'), 'Alice B.'));
    await assertFails(set(ref(dbAs('alice'), 'users/alice/displayName'), ''));
    await assertFails(set(ref(dbAs('alice'), 'users/alice/displayName'), 'x'.repeat(51)));
  });

  it('never allow changing the username', async () => {
    await update(ref(dbAs('alice')), { 'usernames/alice2': 'alice' }).catch(() => {});
    await assertFails(set(ref(dbAs('alice'), 'users/alice/username'), 'alice2'));
  });

  it('reject unknown fields', async () => {
    await assertFails(set(ref(dbAs('alice'), 'users/alice/isAdmin'), true));
  });

  it('cannot be deleted down to an invalid shape', async () => {
    await assertFails(remove(ref(dbAs('alice'), 'users/alice/displayName')));
  });
});

describe('favorites and services', () => {
  beforeEach(() => signUp('alice', 'alice'));

  it('store TMDB movies by id', async () => {
    const db = dbAs('alice');
    await assertSucceeds(
      set(ref(db, 'users/alice/favorites/329865'), { title: 'Arrival', posterPath: '/a.jpg', releaseDate: '2016-11-11', addedAt: 1 }),
    );
    await assertSucceeds(remove(ref(db, 'users/alice/favorites/329865')));
    await assertFails(set(ref(db, 'users/alice/favorites/not-an-id'), { title: 'X', addedAt: 1 }));
    await assertFails(set(ref(db, 'users/alice/favorites/1'), { title: 'X' }));
    await assertFails(set(ref(db, 'users/alice/favorites/1'), { title: 'X', addedAt: 1, extra: 1 }));
  });

  it('store TMDB streaming providers by id', async () => {
    const db = dbAs('alice');
    await assertSucceeds(set(ref(db, 'users/alice/services/8'), { name: 'Netflix', logoPath: '/n.jpg' }));
    await assertSucceeds(remove(ref(db, 'users/alice/services/8')));
    await assertFails(set(ref(db, 'users/alice/services/8'), { logoPath: '/n.jpg' }));
  });

  it('cannot be written for another user', async () => {
    await assertFails(set(ref(dbAs('bob'), 'users/alice/services/8'), { name: 'Netflix' }));
  });
});
