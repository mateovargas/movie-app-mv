import { useEffect, useState } from 'react';
import { getWatchOptions, imageUrl, REGION, type TmdbProvider, type WatchOptions } from '../lib/tmdb';
import { removeFavorite, type FavoriteMovie, type UserProfile } from '../lib/users';
import Poster from './Poster';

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
  const [options, setOptions] = useState<WatchOptions | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getWatchOptions(id, controller.signal).then(setOptions, () => !controller.signal.aborted && setError(true));
    return () => controller.abort();
  }, [id]);

  const streaming = options?.flatrate ?? [];
  const onMine = streaming.filter((p) => myServices.has(p.provider_id));

  return (
    <li className="card flex gap-5 p-4 sm:p-5">
      <div className="w-20 shrink-0 sm:w-24">
        <Poster path={movie.posterPath} title={movie.title} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold">{movie.title}</h3>
            {movie.releaseDate && <p className="text-sm text-muted">{movie.releaseDate.slice(0, 4)}</p>}
          </div>
          <button type="button" className="text-sm text-muted hover:text-danger" onClick={onRemove}>
            Remove<span className="sr-only"> {movie.title} from favourites</span>
          </button>
        </div>

        <div className="mt-3 text-sm">
          {error ? (
            <p className="text-muted">Couldn’t load streaming info.</p>
          ) : !options ? (
            <p className="text-muted">Checking where to watch…</p>
          ) : streaming.length === 0 ? (
            <p className="text-muted">Not streaming on a subscription service in {REGION}.</p>
          ) : (
            <>
              <p className={onMine.length ? 'font-semibold text-cyan' : 'text-muted'}>
                {onMine.length ? `On your ${onMine.map((p) => p.provider_name).join(', ')}` : 'Streaming on services you don’t have:'}
              </p>
              <ProviderLogos providers={streaming} highlight={myServices} />
            </>
          )}
        </div>
      </div>
    </li>
  );
}

function ProviderLogos({ providers, highlight }: { providers: TmdbProvider[]; highlight: Set<number> }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {providers.map((p) => (
        <li key={p.provider_id} title={p.provider_name}>
          <img
            src={imageUrl(p.logo_path, 'w92')}
            alt={p.provider_name}
            className={`size-9 rounded-lg ${highlight.has(p.provider_id) ? 'ring-2 ring-cyan' : 'opacity-60'}`}
          />
        </li>
      ))}
    </ul>
  );
}
