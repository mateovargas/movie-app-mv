import { useState } from 'react';

type Theme = 'light' | 'dark';

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  );
  const next: Theme = theme === 'light' ? 'dark' : 'light';

  function toggle() {
    const apply = () => {
      document.documentElement.dataset.theme = next;
      setTheme(next);
    };
    if (document.startViewTransition) document.startViewTransition(apply);
    else apply();
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Storage can be unavailable (private mode); the theme still applies for this visit.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${next} mode`}
      title="Switch theme"
      className="grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-cyan"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
        {theme === 'dark' ? (
          <path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0-5 2 3h-4l2-3Zm0 20-2-3h4l-2 3ZM2 12l3-2v4l-3-2Zm20 0-3 2v-4l3 2ZM4.9 4.9l3.5.7-2.8 2.8-.7-3.5Zm14.2 14.2-3.5-.7 2.8-2.8.7 3.5Zm0-14.2-.7 3.5-2.8-2.8 3.5-.7ZM4.9 19.1l.7-3.5 2.8 2.8-3.5.7Z" />
        ) : (
          <path d="M17.75 4.09 15.22 6.03l.91 3.06-2.63-1.81-2.63 1.81.91-3.06-2.53-1.94 3.19-.08L13.5 1l1.06 3.01 3.19.08ZM21.25 11l-1.64 1.25.59 1.98-1.7-1.17-1.7 1.17.59-1.98L15.75 11l2.06-.05.69-1.95.69 1.95 2.06.05Zm-2.28 4.95c.83-.08 1.72 1.1 1.19 1.85-.32.45-.66.87-1.08 1.27C15.17 23 8.84 23 4.94 19.07c-3.91-3.9-3.91-10.24 0-14.14.4-.4.82-.76 1.27-1.08.75-.53 1.93.36 1.85 1.19-.27 2.86.69 5.83 2.89 8.02a9.96 9.96 0 0 0 8.02 2.89Z" />
        )}
      </svg>
    </button>
  );
}
