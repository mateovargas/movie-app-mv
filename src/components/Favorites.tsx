import { useEffect, useState } from 'react';
import { getMovie, type MovieDetails } from '../lib/api';
import { removeFavorite, type FavoriteMovie, type UserProfile } from '../lib/users';
import Poster from './Poster';
import WatchProviders from './WatchProviders';
import { movieHref } from '../hooks/useRoute';

interface Props {
  uid: string;
  profile: UserProfile;
  onDiscover: () => void;
}

export default function Favorites({ uid, profile, onDiscover }: Props) {
  const favorites = Object.entries(profile.favorites ?? {}).sort(([, a], [, b]) => b.addedAt - a.addedAt);
  const myServices = new Set(Object.keys(profile.services ?? {}).map(Number));

  if (favorites.length === 0) {
    return (
      <div className="card p-8 text-center">
        <p className="text-muted">You haven’t saved any movies yet.</p>
        <button type="button" className="btn-primary mt-4" onClick={onDiscover}>Find movies</button>
      </div>
    );
  }

  return (
    <ul className="grid gap-4">
      {favorites.map(([id, movie]) => (
        <FavoriteRow key={id} id={id} movie={movie} myServices={myServices} onRemove={() => removeFavorite(uid, id)} />
      ))}
    </ul>
  );
}

function FavoriteRow({ id, movie, myServices, onRemove }: {
  id: string;
  movie: FavoriteMovie;
  myServices: Set<number>;
  onRemove: () => void;
}) {
  const [details, setDetails] = useState<MovieDetails | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getMovie(id, controller.signal).then(setDetails, () => !controller.signal.aborted && setError(true));
    return () => controller.abort();
  }, [id]);

  const streaming = details?.watch.stream ?? [];
  const onMine = [...streaming, ...(details?.watch.ads ?? []), ...(details?.watch.free ?? [])].filter((p) => myServices.has(p.id));
  const credits = [
    movie.releaseDate?.slice(0, 4),
    details?.directors.length ? `Dir. ${details.directors.map((d) => d.name).join(', ')}` : null,
    details?.runtime ? `${details.runtime} min` : null,
  ].filter(Boolean);

  return (
    <li className="card flex gap-5 p-4 sm:p-5">
      <a href={movieHref(id)} className="w-20 shrink-0 sm:w-24" tabIndex={-1} aria-hidden="true">
        <Poster path={movie.posterPath} title={movie.title} sizes="96px" />
      </a>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold">
              <a href={movieHref(id)} className="hover:text-cyan">{movie.title}</a>
            </h3>
            <p className="text-sm text-muted">{credits.join(' · ')}</p>
            {details && details.cast.length > 0 && (
              <p className="mt-1 text-sm text-muted">With {details.cast.slice(0, 3).map((c) => c.name).join(', ')}</p>
            )}
          </div>
          <button type="button" className="text-sm text-muted hover:text-danger" onClick={onRemove}>
            Remove<span className="sr-only"> {movie.title} from favourites</span>
          </button>
        </div>

        <div className="mt-4">
          {error ? (
            <p className="text-sm text-muted">Couldn’t load streaming info.</p>
          ) : !details ? (
            <p className="text-sm text-muted">Checking where to watch…</p>
          ) : (
            <>
              {onMine.length > 0 && (
                <p className="mb-3 text-sm font-semibold text-cyan">On your {onMine.map((p) => p.name).join(' and ')}</p>
              )}
              <WatchProviders watch={details.watch} mine={myServices} compact />
            </>
          )}
        </div>
      </div>
    </li>
  );
}
