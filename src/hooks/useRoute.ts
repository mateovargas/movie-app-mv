import { useEffect, useState } from 'react';

export type Tab = 'favorites' | 'discover' | 'profile';

export type Route =
  | { name: Tab; params: URLSearchParams }
  | { name: 'movie'; id: number; params: URLSearchParams };

const TABS: Tab[] = ['favorites', 'discover', 'profile'];

/** Reads "#/movie/27205", "#/discover?actor=Tom%20Hardy" or "#/favorites". */
export function parseRoute(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#\/?/, '').split('?');
  const params = new URLSearchParams(query);
  const movie = path.match(/^movie\/(\d+)$/);
  if (movie) return { name: 'movie', id: Number(movie[1]), params };
  return { name: TABS.includes(path as Tab) ? (path as Tab) : 'favorites', params };
}

export const movieHref = (id: number | string) => `#/movie/${id}`;
export const personSearchHref = (role: 'director' | 'actor', name: string) =>
  `#/discover?${new URLSearchParams({ [role]: name })}`;

export function useRoute() {
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  useEffect(() => {
    const onHash = () => setRoute(parseRoute(location.hash));
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);
  return route;
}
