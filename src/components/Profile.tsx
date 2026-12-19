import { useActionState, useEffect, useState } from 'react';
import { imageUrl, listProviders, REGION, type TmdbProvider } from '../lib/tmdb';
import { addService, removeService, signOut, updateDisplayName, type UserProfile } from '../lib/users';

interface Props {
  uid: string;
  email: string | null;
  profile: UserProfile;
}

export default function Profile({ uid, email, profile }: Props) {
  const [message, saveName, isSaving] = useActionState<string | null, FormData>(async (_prev, form) => {
    const name = String(form.get('displayName') ?? '').trim();
    if (!name) return 'Display name can’t be empty.';
    try {
      await updateDisplayName(uid, name);
      return 'Saved.';
    } catch {
      return 'Couldn’t save. Try again.';
    }
  }, null);

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[22rem_1fr]">
      <section className="card space-y-5 p-6 sm:p-8" aria-labelledby="account-heading">
        <h2 id="account-heading" className="font-display text-xl font-semibold">Account</h2>
        <dl className="space-y-3 text-sm">
          <div><dt className="text-muted">Username</dt><dd className="font-medium">@{profile.username}</dd></div>
          <div><dt className="text-muted">Email</dt><dd className="font-medium break-all">{email}</dd></div>
        </dl>
        <form action={saveName} className="space-y-2">
          <label htmlFor="displayName" className="block text-sm font-medium">Display name</label>
          <div className="flex gap-2">
            <input id="displayName" name="displayName" className="field" defaultValue={profile.displayName} maxLength={50} />
            <button type="submit" className="btn-ghost" disabled={isSaving}>Save</button>
          </div>
          {message && <p role="status" className="text-sm text-muted">{message}</p>}
        </form>
        <button type="button" className="btn-ghost w-full" onClick={() => signOut()}>Sign out</button>
      </section>

      <ServicesPicker uid={uid} profile={profile} />
    </div>
  );
}

function ServicesPicker({ uid, profile }: { uid: string; profile: UserProfile }) {
  const [providers, setProviders] = useState<TmdbProvider[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    listProviders(controller.signal).then(setProviders, (e: Error) => !controller.signal.aborted && setError(e.message));
    return () => controller.abort();
  }, []);

  const mine = profile.services ?? {};
  const visible = showAll ? providers : providers?.slice(0, 24);

  return (
    <section aria-labelledby="services-heading">
      <h2 id="services-heading" className="font-display text-xl font-semibold">Your streaming services</h2>
      <p className="mt-1 text-sm text-muted">
        Pick the services you subscribe to in {REGION}. Favourites on them get highlighted.
      </p>

      {error && <p role="alert" className="mt-4 text-danger">{error}</p>}
      {!providers && !error && <p className="mt-4 text-muted">Loading services…</p>}

      {visible && (
        <ul className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-6">
          {visible.map((p) => {
            const selected = Boolean(mine[p.provider_id]);
            return (
              <li key={p.provider_id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => (selected ? removeService(uid, p.provider_id) : addService(uid, p))}
                  className={`card flex w-full flex-col items-center gap-2 p-3 text-center text-xs transition ${
                    selected ? 'border-cyan bg-raised' : 'hover:border-cyan/50'
                  }`}
                >
                  <img src={imageUrl(p.logo_path, 'w92')} alt="" className="size-12 rounded-xl" loading="lazy" />
                  <span className="line-clamp-2 font-medium">{p.provider_name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {providers && providers.length > 24 && (
        <button type="button" className="btn-ghost mt-5" onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Show fewer' : `Show all ${providers.length}`}
        </button>
      )}
    </section>
  );
}
