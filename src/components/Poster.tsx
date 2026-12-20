import { imageUrl } from '../lib/api';

/** A film poster; the browser picks the size that's sharp on the current screen. */
export default function Poster({ path, title, sizes = '(min-width: 1024px) 200px, 45vw' }: {
  path?: string | null;
  title: string;
  sizes?: string;
}) {
  return (
    <div className="aspect-2/3 overflow-hidden rounded-xl bg-raised">
      {path ? (
        <img
          src={imageUrl(path, 'w342')}
          srcSet={`${imageUrl(path, 'w185')} 185w, ${imageUrl(path, 'w342')} 342w, ${imageUrl(path, 'w780')} 780w`}
          sizes={sizes}
          alt={`Poster for ${title}`}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="grid h-full place-items-center p-3 text-center text-sm text-muted">{title}</div>
      )}
    </div>
  );
}
