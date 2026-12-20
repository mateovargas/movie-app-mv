import { useEffect, useRef } from 'react';
import AuthScreen from './components/AuthScreen';
import Discover from './components/Discover';
import Favorites from './components/Favorites';
import MovieDetails from './components/MovieDetails';
import Profile from './components/Profile';
import ThemeToggle from './components/ThemeToggle';
import { useAuth } from './hooks/useAuth';
import { useProfile } from './hooks/useProfile';
import { useRoute, type Tab } from './hooks/useRoute';
import type { User } from 'firebase/auth';

const TABS: { id: Tab; label: string }[] = [
  { id: 'favorites', label: 'Favourites' },
  { id: 'discover', label: 'Discover' },
  { id: 'profile', label: 'Profile' },
];

// Mark history entries made inside the app, so "Back" on a movie page knows it can go back.
addEventListener('hashchange', () => {
  if (!history.state?.inApp) history.replaceState({ ...history.state, inApp: true }, '');
});

export default function App() {
  const user = useAuth();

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
            <span className="hidden transition-colors group-hover:text-cyan sm:inline">Mateo Vargas</span>
          </a>
          <ThemeToggle />
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
        {user === undefined ? <p className="text-muted">Loading…</p> : user ? <SignedIn user={user} /> : <AuthScreen />}
      </main>

      <footer className="mx-auto max-w-5xl px-5 pb-10 text-xs text-muted sm:px-8">
        This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability data by JustWatch.
      </footer>
    </>
  );
}

function SignedIn({ user }: { user: User }) {
  const { profile, error } = useProfile(user.uid);
  const route = useRoute();
  const tab = route.name === 'movie' ? null : route.name;

  // Remember each page's scroll position; open movie pages at the top.
  const scroll = useRef<Record<string, number>>({});
  const key = route.name === 'movie' ? `movie/${route.id}` : route.name;
  const lastKey = useRef(key);
  useEffect(() => {
    if (lastKey.current !== key) {
      scroll.current[lastKey.current] = scrollY;
      lastKey.current = key;
      requestAnimationFrame(() => scrollTo(0, scroll.current[key] ?? 0));
    }
  }, [key]);

  if (profile === undefined) return <p className="text-muted">Loading your profile…</p>;
  if (!profile) return <p role="alert" className="text-danger">{error ?? 'Your profile couldn’t be found.'}</p>;

  return (
    <>
      {route.name === 'movie' && <MovieDetails id={route.id} uid={user.uid} profile={profile} />}

      <header className={`mb-8 sm:mb-10 ${tab ? '' : 'hidden'}`}>
        <p className="eyebrow mb-3">@{profile.username}</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Hi, {profile.displayName}
        </h1>
        <nav aria-label="Sections" className="mt-6 flex gap-1 overflow-x-auto">
          {TABS.map((t) => (
            <a
              key={t.id}
              href={`#/${t.id}`}
              aria-current={tab === t.id ? 'page' : undefined}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                tab === t.id ? 'bg-raised text-cyan' : 'text-muted hover:text-fg'
              }`}
            >
              {t.label}
              {t.id === 'favorites' && profile.favorites && (
                <span className="ml-1.5 text-muted">{Object.keys(profile.favorites).length}</span>
              )}
            </a>
          ))}
        </nav>
      </header>

      {tab === 'favorites' && <Favorites uid={user.uid} profile={profile} onDiscover={() => (location.hash = '#/discover')} />}
      {/* Kept mounted so search results survive a trip to a movie page and back. */}
      <div hidden={tab !== 'discover'}>
        <Discover uid={user.uid} profile={profile} params={route.name === 'discover' ? route.params : null} />
      </div>
      {tab === 'profile' && <Profile uid={user.uid} email={user.email} profile={profile} />}
    </>
  );
}
