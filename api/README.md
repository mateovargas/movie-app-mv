# Movie API

A small API over [TMDB](https://developer.themoviedb.org) that the web app calls. It keeps the TMDB token
secret and adds what TMDB can't do in one call: finding films by director and actors, together.
Runs as a [Cloudflare Worker](https://developers.cloudflare.com/workers/) (free tier: 100,000 requests a day).

## Endpoints

All `GET`, all JSON. Errors come back as `{ "error": "…" }` with a 4xx/5xx status.

| Endpoint | What it returns |
| --- | --- |
| `/movies?title=&director=&actor=&genre=&year=&page=` | Movies matching **every** filter given (at least one). 20 per page. |
| `/movies/:id?region=US` | Details: poster, backdrop, runtime, genres, directors, top cast, and where it streams, rents or sells in that country. |
| `/movies/:id/watch?region=US` | Just where to watch it: `stream` (subscription), `ads` (free with ads), `free`, `rent`, `buy`, each a list of services. Lighter than full details. |
| `/movies/:id/posters?language=en` | Every poster TMDB has for the film, best rated first. English and textless by default; `language=en,es` adds others. |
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

### Where to watch

`/movies/:id` (as `watch`) and `/movies/:id/watch` return:

```json
{
  "region": "US",
  "link": "https://www.themoviedb.org/movie/27205-inception/watch?locale=US",
  "stream": [{ "id": 9, "name": "Prime Video", "logoPath": "/…jpg" }],
  "ads":    [{ "id": 73, "name": "Tubi TV", "logoPath": "/…jpg" }],
  "free":   [],
  "rent":   [{ "id": 2, "name": "Apple TV", "logoPath": "/…jpg" }],
  "buy":    [{ "id": 2, "name": "Apple TV", "logoPath": "/…jpg" }]
}
```

Service ids match `/providers`, so they can be compared with the services a user has saved. TMDB gets this
data from JustWatch and doesn't offer links straight into each service's app; `link` goes to TMDB's page,
which has them.

### Posters

Every movie in every response has a `poster` with ready-made links (or `null` if TMDB has none):

```json
"poster": {
  "small": "https://image.tmdb.org/t/p/w185/abc.jpg",
  "medium": "https://image.tmdb.org/t/p/w342/abc.jpg",
  "large": "https://image.tmdb.org/t/p/w780/abc.jpg",
  "original": "https://image.tmdb.org/t/p/original/abc.jpg"
}
```

Details also include `backdrop`, the wide still TMDB shows behind a film's title, in the same shape
(300, 780 and 1280px wide, plus original). Images are served straight from TMDB's image CDN, which needs no key.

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
