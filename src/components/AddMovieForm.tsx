import { useActionState, useRef } from 'react';
import type { NewMovie } from '../lib/movies';

interface Props {
  onAdd: (movie: NewMovie) => Promise<void>;
}

type State = { error: string | null };

export default function AddMovieForm({ onAdd }: Props) {
  const formRef = useRef<HTMLFormElement>(null);

  const [state, submit, isPending] = useActionState<State, FormData>(async (_prev, form) => {
    const movie: NewMovie = {
      title: String(form.get('title') ?? '').trim(),
      openingText: String(form.get('openingText') ?? '').trim(),
      releaseDate: String(form.get('releaseDate') ?? ''),
    };
    if (!movie.title) return { error: 'Give the movie a title.' };
    try {
      await onAdd(movie);
      formRef.current?.reset();
      return { error: null };
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Something went wrong.' };
    }
  }, { error: null });

  return (
    <form ref={formRef} action={submit} className="card space-y-5 p-6 sm:p-8" noValidate>
      <h2 className="font-display text-xl font-semibold">Add a movie</h2>

      <div className="space-y-2">
        <label htmlFor="title" className="block text-sm font-medium">Title</label>
        <input id="title" name="title" type="text" className="field" placeholder="Arrival" required />
      </div>

      <div className="space-y-2">
        <label htmlFor="releaseDate" className="block text-sm font-medium">Release date</label>
        <input id="releaseDate" name="releaseDate" type="date" className="field" />
      </div>

      <div className="space-y-2">
        <label htmlFor="openingText" className="block text-sm font-medium">Opening text</label>
        <textarea id="openingText" name="openingText" rows={4} className="field resize-y" />
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}

      <button type="submit" className="btn-primary w-full sm:w-auto" disabled={isPending}>
        {isPending ? 'Saving…' : 'Add movie'}
      </button>
    </form>
  );
}
