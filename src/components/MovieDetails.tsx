import { useEffect, useState } from 'react';
import { getMovie, imageUrl, REGION, type MovieDetails as Details, type Provider } from '../lib/api';
import { personSearchHref } from '../hooks/useRoute';
import { addFavorite, removeFavorite, type UserProfile } from '../lib/users';
import Poster from './Poster';

interface Props {
  id: number;
  uid: string;
  profile: UserProfile;
}

export default function MovieDetails({ id, uid, profile }: Props) {
  const [movie, setMovie] = useState<Details | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setMovie(null);
    setError(null);
    getMovie(id, controller.signal).then(setMovie, (e: Error) => !controller.signal.aborted && setError(e.message));
    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    document.title = movie ? `${movie.title} | Movies` : 'Movies | Mateo Vargas';
  }, [movie]);

  return (
    <article>
      <BackLink />
      {error && <p role="alert" className="card mt-6 p-6 text-danger">{error}</p>}
      {!movie && !error && <DetailsSkeleton />}
      {movie && <Loaded movie={movie} uid={uid} profile={profile} />}
    </article>
  );
}

function BackLink() {
  // Go back if we came from inside the app (keeps the search and scroll position), else to Discover.
  const cameFromApp = history.state?.inApp || document.referrer.startsWith(location.origin);
  return (
    <a
      href="#/discover"
      onClick={(e) => {
        if (cameFromApp && history.length > 1) {
          e.preventDefault();
          history.back();
        }
      }}
      className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-cyan"
    >
      <span aria-hidden="true">←</span> Back
    </a>
  );
}

function Loaded({ movie, uid, profile }: { movie: Details; uid: string; profile: UserProfile }) {
  const saved = Boolean(profile.favorites?.[movie.id]);
  const myServices = new Set(Object.keys(profile.services ?? {}).map(Number));
  const facts = [
    movie.year,
    movie.runtime ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m` : null,
    movie.rating !== null ? `★ ${movie.rating}` : null,
  ].filter(Boolean);

  return (
    <>
      {/* Backdrop: fades into the page so the poster and title can sit over its lower edge. */}
      <div className="relative -mx-5 mt-6 overflow-hidden sm:mx-0 sm:rounded-3xl">
        {movie.backdrop ? (
          <img
            src={movie.backdrop.medium}
            srcSet={`${movie.backdrop.small} 300w, ${movie.backdrop.medium} 780w, ${movie.backdrop.large} 1280w`}
            sizes="(min-width: 1024px) 1024px, 100vw"
            alt=""
            className="aspect-video max-h-[28rem] w-full object-cover"
          />
        ) : (
          <div className="aspect-[3/1] w-full bg-raised" />
        )}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
      </div>

      <div className="relative -mt-24 grid gap-6 sm:-mt-40 sm:grid-cols-[12rem_1fr] sm:gap-8 lg:grid-cols-[15rem_1fr]">
        <div className="w-36 shadow-2xl sm:w-auto">
          <Poster path={movie.posterPath} title={movie.title} sizes="(min-width: 1024px) 240px, (min-width: 640px) 192px, 144px" />
        </div>
        <div className="sm:pt-28 lg:pt-32">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{movie.title}</h1>
          <p className="mt-2 text-muted">{facts.join(' · ')}</p>
          {movie.genres.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {movie.genres.map((g) => (
                <li key={g.id} className="rounded-full border border-line px-3 py-1 text-xs font-medium text-muted">{g.name}</li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className={`${saved ? 'btn-ghost' : 'btn-primary'} mt-6`}
            aria-pressed={saved}
            onClick={() => (saved ? removeFavorite(uid, movie.id) : addFavorite(uid, movie))}
          >
            {saved ? '★ In your favourites' : '☆ Add to favourites'}
          </button>
        </div>
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-12">
          <section aria-labelledby="overview-heading">
            <h2 id="overview-heading" className="sr-only">Overview</h2>
            {movie.tagline && <p className="font-display text-xl text-fg italic">“{movie.tagline}”</p>}
            <p className="mt-4 max-w-prose text-lg leading-8 text-muted">{movie.overview || 'No overview yet.'}</p>
            {movie.directors.length > 0 && (
              <p className="mt-6 text-sm">
                <span className="text-muted">Directed by </span>
                {movie.directors.map((d, i) => (
                  <span key={d.id}>
                    {i > 0 && ', '}
                    <a href={personSearchHref('director', d.name)} className="font-semibold text-fg hover:text-cyan">{d.name}</a>
                  </span>
                ))}
              </p>
            )}
          </section>

          <section aria-labelledby="cast-heading">
            <h2 id="cast-heading" className="font-display text-2xl font-semibold">Cast</h2>
            {movie.cast.length === 0 ? (
              <p className="mt-4 text-muted">No cast listed.</p>
            ) : (
              <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-4">
                {movie.cast.map((c) => (
                  <li key={c.id}>
                    <a href={personSearchHref('actor', c.name)} className="group block" title={`Films with ${c.name}`}>
                      <div className="aspect-2/3 overflow-hidden rounded-xl bg-raised">
                        {c.profilePath ? (
                          <img src={imageUrl(c.profilePath, 'w185')} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                        ) : (
                          <div className="grid h-full place-items-center font-display text-3xl text-muted" aria-hidden="true">
                            {c.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                          </div>
                        )}
                      </div>
                      <p className="mt-2 font-semibold leading-snug group-hover:text-cyan">{c.name}</p>
                      {c.character && <p className="text-sm text-muted">{c.character}</p>}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside aria-labelledby="watch-heading" className="card h-fit space-y-5 p-6">
          <h2 id="watch-heading" className="font-display text-xl font-semibold">Where to watch in {REGION}</h2>
          <WatchGroup label="Stream" providers={movie.watch.stream} mine={myServices} />
          <WatchGroup label="Rent" providers={movie.watch.rent} mine={myServices} />
          <WatchGroup label="Buy" providers={movie.watch.buy} mine={myServices} />
          {!movie.watch.stream.length && !movie.watch.rent.length && !movie.watch.buy.length && (
            <p className="text-sm text-muted">Not available to watch online here yet.</p>
          )}
          {movie.watch.link && (
            <a href={movie.watch.link} target="_blank" rel="noopener noreferrer" className="block text-sm font-medium text-cyan hover:underline">
              All options on TMDB <span className="sr-only">(opens in a new tab)</span>↗
            </a>
          )}
        </aside>
      </div>
    </>
  );
}

function WatchGroup({ label, providers, mine }: { label: string; providers: Provider[]; mine: Set<number> }) {
  if (!providers.length) return null;
  return (
    <div>
      <h3 className="text-xs font-semibold tracking-widest text-muted uppercase">{label}</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {providers.map((p) => (
          <li key={p.id} title={mine.has(p.id) ? `${p.name} (yours)` : p.name}>
            <img
              src={imageUrl(p.logoPath, 'w92')}
              alt={p.name}
              className={`size-11 rounded-xl ${mine.has(p.id) ? 'ring-2 ring-cyan ring-offset-2 ring-offset-surface' : ''}`}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function DetailsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading movie" className="animate-pulse">
      <div className="mt-6 aspect-video max-h-[28rem] rounded-3xl bg-raised" />
      <div className="mt-8 h-10 w-2/3 rounded-lg bg-raised" />
      <div className="mt-4 h-4 w-1/3 rounded bg-raised" />
    </div>
  );
}

