# Movies

A small React app that saves movies to a Firebase Realtime Database. Built with
[Vite](https://vite.dev), React 19, TypeScript and Tailwind CSS 4, and styled to match
[mateovargas.github.io](https://mateovargas.github.io) (same colour tokens, fonts and light/dark theme).

## Develop

Requires Node.js 22 or newer.

```sh
npm install
npm run dev       # http://localhost:5173
npm test          # Vitest + Testing Library
npm run build     # type-check, then build to dist/
npm run preview   # serve the built site
```

## Configuration

The app talks to Firebase's REST API. By default it uses the original project's database; to point it
elsewhere, copy `.env.example` to `.env.local` and set `VITE_FIREBASE_DB_URL`. For the deployed site, set a
repository variable of the same name under **Settings → Secrets and variables → Actions → Variables**.

## Layout

| Path | What it is |
| --- | --- |
| `src/App.tsx` | Page layout, loading and error states. |
| `src/components/` | Add-movie form, movie card, theme toggle. |
| `src/lib/movies.ts` | Firebase REST calls and response parsing. |
| `src/styles.css` | Colour tokens for the dark and light themes, fonts and shared styles. |

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes the site to
`https://mateovargas.github.io/movie-app-mv/`. This needs **Settings → Pages → Build and deployment → Source**
set to **GitHub Actions**.
