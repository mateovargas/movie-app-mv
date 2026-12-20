# Movies

Save your favourite movies and see which of your streaming services has them. Built with
[Vite](https://vite.dev), React 19, TypeScript and Tailwind CSS 4, styled to match
[mateovargas.github.io](https://mateovargas.github.io). Accounts and data live in Firebase
(Authentication + Realtime Database). Movie and streaming data comes from [TMDB](https://www.themoviedb.org)
through our own small API in [`api/`](api/README.md), which keeps the TMDB token secret and adds search by
director and actors.

## Develop

Requires Node.js 22+. The Firebase emulators also need Java 25+.

```sh
npm install && npm --prefix api install
cp api/.dev.vars.example api/.dev.vars   # paste your TMDB read access token
npm run emulators      # terminal 1: local Firebase Auth + Database, no project needed
npm run api            # terminal 2: the movie API on http://localhost:8787
npm run dev:emulators  # terminal 3: the app, pointed at both
```

To use a real Firebase project instead of the emulators, copy `.env.example` to `.env.local`, fill in the
`VITE_FIREBASE_*` values and run `npm run dev`.

```sh
npm test            # unit tests (Vitest)
npm run test:rules  # security-rules tests against the database emulator
npm run build       # type-check, then build to dist/
```

## Data model

Passwords are never stored in the database: Firebase Authentication keeps the email and a hashed password.

```
users/{uid}
  username:     "mateo_v"         unique, lowercase, can't change
  displayName:  "Mateo Vargas"
  createdAt:    1734567890000
  favorites/{tmdbMovieId}:   { title, posterPath?, releaseDate?, addedAt }
  services/{tmdbProviderId}: { name, logoPath? }

usernames/{username}: uid         reserves each username for one account
```

`database.rules.json` enforces this shape, keeps each profile private to its owner, and makes usernames
unique. Sign-up writes the profile and the username claim in one atomic update.

## Setting up a Firebase project

1. Create a project in the [Firebase console](https://console.firebase.google.com) and add a **Web app**.
2. **Authentication → Sign-in method**: enable **Email/Password**.
3. **Realtime Database**: create a database, then deploy the rules: `npx firebase deploy --only database --project <id>`.
4. **Authentication → Settings → Authorized domains**: add `mateovargas.github.io`.
5. Put the web app's config in `.env.local` (see `.env.example`).

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`: unit tests, rules tests, build, then publish to
`https://mateovargas.github.io/movie-app-mv/`. Set **Settings → Pages → Source** to **GitHub Actions**, and add
the `VITE_*` values from `.env.example` under **Settings → Secrets and variables → Actions → Variables**.

These values end up in the public JavaScript bundle. That's expected for a Firebase web config: the security
rules protect the data. The TMDB token is not among them; it lives only in the API (see `api/README.md`).

This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming data by JustWatch.
