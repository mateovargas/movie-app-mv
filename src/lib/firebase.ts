import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectDatabaseEmulator, getDatabase } from 'firebase/database';

const env = import.meta.env;
const useEmulators = env.VITE_USE_EMULATORS === 'true';

// With the emulators, any project id starting with "demo-" works offline.
const app = initializeApp(
  useEmulators
    ? {
        apiKey: 'demo-key',
        projectId: 'demo-movie-app',
        databaseURL: 'http://127.0.0.1:9000?ns=demo-movie-app',
      }
    : {
        apiKey: env.VITE_FIREBASE_API_KEY,
        authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: env.VITE_FIREBASE_PROJECT_ID,
        databaseURL: env.VITE_FIREBASE_DATABASE_URL,
        appId: env.VITE_FIREBASE_APP_ID,
      },
);

export const auth = getAuth(app);
export const db = getDatabase(app);

if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectDatabaseEmulator(db, '127.0.0.1', 9000);
}
