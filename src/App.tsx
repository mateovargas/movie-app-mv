import { useCallback, useEffect, useState } from 'react';
import AddMovieForm from './components/AddMovieForm';
import MovieCard from './components/MovieCard';
import ThemeToggle from './components/ThemeToggle';
import { addMovie, fetchMovies, type Movie, type NewMovie } from './lib/movies';

export default function App() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      setMovies(await fetchMovies(signal));
    } catch (e) {
      if (signal?.aborted) return;
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  async function handleAdd(movie: NewMovie) {
    const saved = await addMovie(movie);
    setMovies((current) => [...current, saved]);
  }

  let content;
  if (error) {
    content = (
      <p role="alert" className="card p-6 text-danger">
        {error}
      </p>
    );
  } else if (isLoading) {
    content = <p className="text-muted">Loading movies…</p>;
  } else if (movies.length === 0) {
    content = <p className="text-muted">No movies yet. Add the first one.</p>;
  } else {
    content = (
      <ul className="grid gap-4">
        {movies.map((movie) => (
          <MovieCard key={movie.id} {...movie} />
        ))}
      </ul>
    );
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[32rem] bg-[radial-gradient(60rem_24rem_at_50%_-6rem,color-mix(in_oklab,var(--color-teal)_22%,transparent),transparent)]"
      />
      <header className="sticky top-0 z-50 border-b border-line/70 bg-ink/75 backdrop-blur-lg">
        <nav className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 sm:px-8">
          <a href="https://mateovargas.github.io" className="group flex items-center gap-3 font-display text-lg font-semibold">
            <span className="grid size-9 place-items-center rounded-lg bg-cyan text-sm font-bold text-ink transition-transform group-hover:-rotate-6" aria-hidden="true">
              MV
            </span>
            <span className="transition-colors group-hover:text-cyan">Mateo Vargas</span>
          </a>
          <ThemeToggle />
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl px-5 pb-24 pt-12 sm:px-8 sm:pt-20">
        <header className="mb-10 sm:mb-14">
          <p className="eyebrow mb-3">Web app</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">Movies</h1>
          <p className="mt-4 max-w-2xl text-lg text-pretty text-muted">
            A small React app that saves movies to a Firebase Realtime Database.
          </p>
        </header>

        <div className="grid items-start gap-8 lg:grid-cols-[22rem_1fr]">
          <div className="lg:sticky lg:top-24">
            <AddMovieForm onAdd={handleAdd} />
          </div>
          <section aria-labelledby="list-heading" className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h2 id="list-heading" className="font-display text-xl font-semibold">
                Your movies{!isLoading && !error && <span className="ml-2 text-muted">({movies.length})</span>}
              </h2>
              <button type="button" className="btn-ghost" onClick={() => load()} disabled={isLoading}>
                Refresh
              </button>
            </div>
            {content}
          </section>
        </div>
      </main>
    </>
  );
}
