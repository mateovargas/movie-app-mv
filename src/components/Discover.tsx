import { useState } from 'react';
import { searchMovies, type TmdbMovie } from '../lib/tmdb';
import { addFavorite, removeFavorite, type UserProfile } from '../lib/users';
import Poster from './Poster';

interface Props {
  uid: string;
  profile: UserProfile;
}

export default function Discover({ uid, profile }: Props) {
  const [results, setResults] = useState<TmdbMovie[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  // React clears the form after submitting; keep the query so it stays in the box.
  const [query, setQuery] = useState('');

  async function search(form: FormData) {
    const query = String(form.get('query') ?? '').trim();
    setQuery(query);
    if (!query) return;
    setIsSearching(true);
    setError(null);
    try {
      setResults(await searchMovies(query));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Search failed.');
    }
    setIsSearching(false);
  }

  return (
    <section aria-labelledby="discover-heading">
      <h2 id="discover-heading" className="sr-only">Discover</h2>
      <form action={search} role="search" className="flex gap-3">
        <label htmlFor="query" className="sr-only">Search movies</label>
        <input id="query" name="query" type="search" className="field flex-1" placeholder="Search for a movie…" defaultValue={query} />
        <button type="submit" className="btn-primary" disabled={isSearching}>
          {isSearching ? 'Searching…' : 'Search'}
        </button>
      </form>

      {error && <p role="alert" className="mt-6 text-danger">{error}</p>}
      {results?.length === 0 && <p className="mt-6 text-muted">No movies found.</p>}

      {results && results.length > 0 && (
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {results.map((movie) => {
            const saved = Boolean(profile.favorites?.[movie.id]);
            return (
              <li key={movie.id} className="flex flex-col">
                <Poster path={movie.poster_path} title={movie.title} />
                <h3 className="mt-3 font-display font-semibold leading-snug">{movie.title}</h3>
                <p className="text-sm text-muted">{movie.release_date?.slice(0, 4) || 'Unreleased'}</p>
                <button
                  type="button"
                  className={`${saved ? 'btn-ghost' : 'btn-primary'} mt-3 px-3 py-2`}
                  aria-pressed={saved}
                  onClick={() => (saved ? removeFavorite(uid, movie.id) : addFavorite(uid, movie))}
                >
                  {saved ? '★ Favourite' : '☆ Add to favourites'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
