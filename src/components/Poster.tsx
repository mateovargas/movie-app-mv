import { imageUrl } from '../lib/tmdb';

export default function Poster({ path, title }: { path?: string | null; title: string }) {
  const src = imageUrl(path, 'w342');
  return (
    <div className="aspect-2/3 overflow-hidden rounded-xl bg-raised">
      {src ? (
        <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <div className="grid h-full place-items-center p-3 text-center text-sm text-muted">{title}</div>
      )}
    </div>
  );
}
