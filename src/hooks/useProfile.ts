import { useEffect, useState } from 'react';
import { watchProfile, type UserProfile } from '../lib/users';

/** The live profile at /users/{uid}; `undefined` while loading. */
export function useProfile(uid: string) {
  const [profile, setProfile] = useState<UserProfile | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  useEffect(
    () =>
      watchProfile(uid, setProfile, (e) => {
        setError(e.message);
        setProfile(null);
      }),
    [uid],
  );
  return { profile, error };
}
