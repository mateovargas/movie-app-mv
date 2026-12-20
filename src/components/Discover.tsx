import { useEffect, useState } from 'react';
import { listGenres, searchMovies, type Genre, type MovieQuery, type MovieSearchResult } from '../lib/api';
import { addFavorite, removeFavorite, type UserProfile } from '../lib/users';
import { movieHref } from '../hooks/useRoute';
import Poster from './Poster';
import StreamingSummary from './StreamingSummary';

interface Props {
  uid: string;
  profile: UserProfile;
  /** Search from the URL, e.g. #/discover?actor=Tom%20Hardy (links on movie pages use this). */
  params: URLSearchParams | null;
}

export default function Discover({ uid, profile, params }: Props) {
  const [genres, setGenres] = useState<Genre[]>([]);
  // React clears the form after submitting; keep the query to refill it and to load more pages.
  const [query, setQuery] = useState<MovieQuery>({});
  const [result, setResult] = useState<MovieSearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    listGenres(controller.signal).then(setGenres, () => {});
    return () => controller.abort();
  }, []);

  const linked = params?.toString() ?? '';
  useEffect(() => {
    if (!linked) return;
    const p = new URLSearchParams(linked);
    const q: MovieQuery = {
      title: p.get('title') ?? undefined,
      director: p.get('director') ?? undefined,
      actors: p.getAll('actor'),
      genre: p.get('genre') ? Number(p.get('genre')) : undefined,
      year: p.get('year') ? Number(p.get('year')) : undefined,
    };
    setQuery(q);
    run(q);
    // Clear the parameters so going back here doesn't search again.
    history.replaceState(history.state, '', '#/discover');
  }, [linked]);

  async function run(q: MovieQuery, append = false) {
    setIsLoading(true);
    setError(null);
    try {
      const next = await searchMovies(q);
      setResult((prev) => (append && prev ? { ...next, results: [...prev.results, ...next.results] } : next));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Search failed.');
      if (!append) setResult(null);
    }
    setIsLoading(false);
  }

  function search(form: FormData) {
    const text = (name: string) => String(form.get(name) ?? '').trim();
    const q: MovieQuery = {
      title: text('title'),
      director: text('director'),
      actors: text('actors').split(',').map((a) => a.trim()).filter(Boolean),
      genre: text('genre') ? Number(text('genre')) : undefined,
      year: text('year') ? Number(text('year')) : undefined,
    };
    setQuery(q);
    if (!q.title && !q.director && !q.actors?.length && !q.genre && !q.year) {
      setError('Fill in at least one field.');
      return;
    }
    run(q);
  }

  const matchedText = result && describeMatch(result);
  const myServices = new Set(Object.keys(profile.services ?? {}).map(Number));

  return (
    <section aria-labelledby="discover-heading">
      <h2 id="discover-heading" className="sr-only">Discover</h2>
      <form action={search} role="search" key={JSON.stringify(query)} className="card grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-6">
        <Field id="title" label="Title" className="lg:col-span-2" defaultValue={query.title} placeholder="Inception" />
        <Field id="director" label="Director" className="lg:col-span-2" defaultValue={query.director} placeholder="Christopher Nolan" />
        <Field id="actors" label="Actors" className="lg:col-span-2" defaultValue={query.actors?.join(', ')} placeholder="Leonardo DiCaprio, Tom Hardy" />
        <div className="space-y-2 lg:col-span-2">
          <label htmlFor="genre" className="block text-sm font-medium">Genre</label>
          <select id="genre" name="genre" className="field" defaultValue={query.genre ?? ''} key={`${genres.length}-${query.genre}`}>
            <option value="">Any genre</option>
            {genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <Field id="year" label="Year" type="number" min={1870} max={2100} defaultValue={query.year?.toString()} placeholder="2010" />
        <div className="flex items-end sm:col-span-2 lg:col-span-3">
          <button type="submit" className="btn-primary w-full lg:w-auto" disabled={isLoading}>
            {isLoading && !result ? 'Searching…' : 'Search'}
          </button>
        </div>
      </form>

      {error && <p role="alert" className="mt-6 text-danger">{error}</p>}

      {result && (
        <>
          <p className="mt-8 text-muted" role="status">
            {result.totalResults === 0 ? 'No movies found' : `${result.totalResults.toLocaleString()} ${result.totalResults === 1 ? 'movie' : 'movies'}`}
            {matchedText && <> {matchedText}</>}.
          </p>
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
            {result.results.map((movie) => {
              const saved = Boolean(profile.favorites?.[movie.id]);
              return (
                <li key={movie.id} className="flex flex-col">
                  <a href={movieHref(movie.id)} className="group">
                    <div className="transition duration-300 group-hover:-translate-y-1">
                      <Poster path={movie.posterPath} title={movie.title} />
                    </div>
                    <h3 className="mt-3 font-display font-semibold leading-snug group-hover:text-cyan">{movie.title}</h3>
                  </a>
                  <p className="text-sm text-muted">
                    {movie.year ?? 'Unreleased'}
                    {movie.rating !== null && <> · ★ {movie.rating}</>}
                  </p>
                  <StreamingSummary movieId={movie.id} mine={myServices} />
                  <div className="mt-auto pt-3">
                    <button
                      type="button"
                      className={`${saved ? 'btn-ghost' : 'btn-primary'} w-full px-3 py-2`}
                      aria-pressed={saved}
                      onClick={() => (saved ? removeFavorite(uid, movie.id) : addFavorite(uid, movie))}
                    >
                      {saved ? '★ Favourite' : '☆ Add to favourites'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          {result.page < result.totalPages && (
            <div className="mt-10 text-center">
              <button type="button" className="btn-ghost" disabled={isLoading} onClick={() => run({ ...query, page: result.page + 1 }, true)}>
                {isLoading ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** "directed by Christopher Nolan, starring Leonardo DiCaprio" — confirms who the names matched. */
function describeMatch({ matched }: MovieSearchResult) {
  const parts = [];
  if (matched.director) parts.push(`directed by ${matched.director.name}`);
  if (matched.actors.length) parts.push(`starring ${matched.actors.map((a) => a.name).join(' and ')}`);
  return parts.join(', ');
}

function Field({ id, label, className = '', ...input }: { id: string; label: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={`space-y-2 ${className}`}>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <input id={id} name={id} className="field" type="text" {...input} />
    </div>
  );
}
