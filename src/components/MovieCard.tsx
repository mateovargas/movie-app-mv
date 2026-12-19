import type { Movie } from '../lib/movies';

function formatDate(value: string) {
  // Dates from the form are YYYY-MM-DD; older entries may be free text, which we show as is.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default function MovieCard({ title, releaseDate, openingText }: Movie) {
  return (
    <li className="card group p-6 transition duration-300 hover:-translate-y-0.5 hover:border-cyan/40">
      <h3 className="font-display text-xl font-semibold text-fg group-hover:text-cyan">{title}</h3>
      {releaseDate && <p className="mt-1 text-sm font-medium text-teal">{formatDate(releaseDate)}</p>}
      {openingText && <p className="mt-3 leading-7 text-pretty text-muted">{openingText}</p>}
    </li>
  );
}
