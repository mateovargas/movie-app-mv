# Movie API

A small API over [TMDB](https://developer.themoviedb.org) that the web app calls. It keeps the TMDB token
secret and adds what TMDB can't do in one call: finding films by director and actors, together.
Runs as a [Cloudflare Worker](https://developers.cloudflare.com/workers/) (free tier: 100,000 requests a day).

## Endpoints

All `GET`, all JSON. Errors come back as `{ "error": "…" }` with a 4xx/5xx status.

| Endpoint | What it returns |
| --- | --- |
| `/movies?title=&director=&actor=&genre=&year=&page=` | Movies matching **every** filter given (at least one). 20 per page. |
| `/movies/:id?region=US` | Details: runtime, genres, directors, top cast, and where it streams, rents or sells in that country. |
| `/genres` | Genre ids and names, for the `genre` filter. |
| `/providers?region=US` | Streaming services in a country, most popular first. |

### Search examples

```
/movies?title=amelie                                  title (accents optional)
/movies?director=greta+gerwig                         everything she directed
/movies?actor=tom+hanks&actor=meg+ryan                films they're both in (or actor=tom+hanks,meg+ryan)
/movies?director=christopher+nolan&actor=michael+caine&genre=878
/movies?genre=35&year=1999                            most popular 1999 comedies
```

The response says which person each name matched, e.g. `"matched": { "director": { "name": "Greta Gerwig", … } }`,
so the app can show "directed by Greta Gerwig". When a name is ambiguous, the API picks the most popular person
known for that role (directing for `director`, acting for `actor`).

How it works: with names, it looks up each person, intersects their filmographies, then filters by title,
genre and year. With a title only, it uses TMDB's text search. With only genre/year, TMDB's discover
endpoint. TMDB responses are cached at Cloudflare's edge for an hour.

## Develop

```sh
cd api
npm install
cp .dev.vars.example .dev.vars   # then paste your TMDB read access token
npm run dev                      # http://localhost:8787
npm test
```

## Deploy

1. Create a free [Cloudflare](https://dash.cloudflare.com/sign-up) account.
2. `npx wrangler login`, then `npx wrangler secret put TMDB_TOKEN` and `npm run deploy`.
   Wrangler prints the URL, like `https://movie-app-mv-api.<you>.workers.dev`.
3. Set that URL as the web app's `VITE_API_URL`.

To deploy from GitHub Actions instead, add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as repository
secrets; `.github/workflows/api.yml` then tests and deploys on every push to `main` that changes `api/`.
Browser access is limited to the origins in `ALLOWED_ORIGINS` in `wrangler.jsonc`.
