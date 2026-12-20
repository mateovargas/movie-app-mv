import { useEffect, useRef, useState } from 'react';
import { getWatch, type Provider, type WatchOptions } from '../lib/api';

/** One line for a movie card: "On your Netflix", "Hulu, Max +1", "Free on Tubi TV"… Loads once visible. */
export default function StreamingSummary({ movieId, mine }: { movieId: number; mine: Set<number> }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [visible, setVisible] = useState(false);
  const [watch, setWatch] = useState<WatchOptions | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return setVisible(true);
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && setVisible(true), { rootMargin: '200px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    getWatch(movieId, controller.signal).then(setWatch, () => !controller.signal.aborted && setFailed(true));
    return () => controller.abort();
  }, [visible, movieId]);

  const { text, highlight } = watch ? summarize(watch, mine) : { text: failed ? '' : '…', highlight: false };
  return (
    <p ref={ref} className={`mt-1 min-h-5 text-sm ${highlight ? 'font-semibold text-cyan' : 'text-muted'}`} aria-live="polite">
      {text}
    </p>
  );
}

const names = (providers: Provider[], max = 2) =>
  providers.length <= max
    ? providers.map((p) => p.name).join(', ')
    : `${providers.slice(0, max).map((p) => p.name).join(', ')} +${providers.length - max}`;

export function summarize(w: WatchOptions, mine: Set<number>): { text: string; highlight: boolean } {
  const yours = [...w.stream, ...w.ads, ...w.free].filter((p) => mine.has(p.id));
  if (yours.length) return { text: `On your ${names(yours)}`, highlight: true };
  if (w.stream.length) return { text: `Streaming on ${names(w.stream)}`, highlight: false };
  const free = [...w.ads, ...w.free];
  if (free.length) return { text: `Free on ${names(free)}`, highlight: false };
  if (w.rent.length || w.buy.length) return { text: 'Rent or buy only', highlight: false };
  return { text: 'Not streaming', highlight: false };
}
