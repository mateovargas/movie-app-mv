import {
  createUserWithEmailAndPassword,
  deleteUser,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
} from 'firebase/auth';
import { get, onValue, ref, remove, set, update } from 'firebase/database';
import { auth, db } from './firebase';
import type { Movie, Provider } from './api';

/**
 * Stored at /users/{uid}. The password is never stored here: Firebase Authentication
 * holds the email and a salted hash of the password.
 */
export interface UserProfile {
  username: string;
  displayName: string;
  createdAt: number;
  /** Keyed by TMDB movie id. */
  favorites?: Record<string, FavoriteMovie>;
  /** Keyed by TMDB watch-provider id. */
  services?: Record<string, StreamingService>;
}

export interface FavoriteMovie {
  title: string;
  posterPath?: string;
  releaseDate?: string;
  addedAt: number;
}

export interface StreamingService {
  name: string;
  logoPath?: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  username: string;
  displayName: string;
}

export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export function normalizeUsername(username: string) {
  return username.trim().toLowerCase();
}

export async function isUsernameAvailable(username: string) {
  const snap = await get(ref(db, `usernames/${normalizeUsername(username)}`));
  return !snap.exists();
}

export async function signUp({ email, password, username, displayName }: SignUpInput) {
  const name = normalizeUsername(username);
  if (!USERNAME_PATTERN.test(name)) {
    throw new Error('Usernames are 3–20 characters: letters, numbers and underscores.');
  }
  if (!displayName.trim()) throw new Error('Add a display name.');
  if (!(await isUsernameAvailable(name))) throw new Error('That username is taken.');

  const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const profile: UserProfile = { username: name, displayName: displayName.trim(), createdAt: Date.now() };
  try {
    // One atomic write: the profile and the username claim succeed or fail together.
    await update(ref(db), {
      [`users/${user.uid}`]: profile,
      [`usernames/${name}`]: user.uid,
    });
  } catch (e) {
    // Someone claimed the name in the meantime: don't leave an account without a profile.
    await deleteUser(user).catch(() => {});
    throw new Error('That username is taken.', { cause: e });
  }
}

export function signIn(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export function signOut() {
  return fbSignOut(auth);
}

/** Calls back with the profile now and on every change. Returns an unsubscribe function. */
export function watchProfile(
  uid: string,
  callback: (profile: UserProfile | null) => void,
  onError?: (error: Error) => void,
) {
  return onValue(ref(db, `users/${uid}`), (snap) => callback(snap.val() as UserProfile | null), onError);
}

export function updateDisplayName(uid: string, displayName: string) {
  return set(ref(db, `users/${uid}/displayName`), displayName.trim());
}

export function addFavorite(uid: string, movie: Pick<Movie, 'id' | 'title' | 'posterPath' | 'releaseDate'>) {
  const favorite: FavoriteMovie = { title: movie.title, addedAt: Date.now() };
  if (movie.posterPath) favorite.posterPath = movie.posterPath;
  if (movie.releaseDate) favorite.releaseDate = movie.releaseDate;
  return set(ref(db, `users/${uid}/favorites/${movie.id}`), favorite);
}

export function removeFavorite(uid: string, movieId: number | string) {
  return remove(ref(db, `users/${uid}/favorites/${movieId}`));
}

export function addService(uid: string, provider: Provider) {
  const service: StreamingService = { name: provider.name };
  if (provider.logoPath) service.logoPath = provider.logoPath;
  return set(ref(db, `users/${uid}/services/${provider.id}`), service);
}

export function removeService(uid: string, providerId: number | string) {
  return remove(ref(db, `users/${uid}/services/${providerId}`));
}

/** Turns Firebase Auth error codes into sentences. */
export function authErrorMessage(error: unknown) {
  const code = (error as { code?: string } | null)?.code ?? '';
  const messages: Record<string, string> = {
    'auth/invalid-credential': 'Wrong email or password.',
    'auth/wrong-password': 'Wrong email or password.',
    'auth/user-not-found': 'Wrong email or password.',
    'auth/invalid-email': 'That email address doesn’t look right.',
    'auth/email-already-in-use': 'There’s already an account with that email.',
    'auth/weak-password': 'Use a password of at least 6 characters.',
    'auth/missing-password': 'Enter a password.',
    'auth/too-many-requests': 'Too many attempts. Wait a minute and try again.',
    'auth/network-request-failed': 'Couldn’t reach the server. Check your connection.',
  };
  return messages[code] ?? (error instanceof Error ? error.message : 'Something went wrong.');
}
