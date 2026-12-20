import { useActionState, useState } from 'react';
import { authErrorMessage, signIn, signUp } from '../lib/users';

type Mode = 'signIn' | 'signUp';

/** React resets the form after each submit, so keep what was typed (except the password) to refill it. */
interface State {
  error: string | null;
  values: Record<string, string>;
}

export default function AuthScreen() {
  const [mode, setMode] = useState<Mode>('signIn');

  const [{ error, values }, submit, isPending] = useActionState<State, FormData>(async (_prev, form) => {
    const field = (name: string) => String(form.get(name) ?? '');
    const values = { email: field('email'), username: field('username'), displayName: field('displayName') };
    try {
      if (mode === 'signIn') await signIn(field('email'), field('password'));
      else
        await signUp({
          email: field('email'),
          password: field('password'),
          username: field('username'),
          displayName: field('displayName'),
        });
      return { error: null, values };
    } catch (e) {
      return { error: authErrorMessage(e), values };
    }
  }, { error: null, values: {} });

  const isSignUp = mode === 'signUp';

  return (
    <div className="mx-auto max-w-md">
      <header className="mb-8 text-center">
        <p className="eyebrow mb-3">Movies</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight">
          {isSignUp ? 'Create your account' : 'Welcome back'}
        </h1>
        <p className="mt-3 text-muted">Save your favourite movies and see where they’re streaming.</p>
      </header>

      <form action={submit} className="card space-y-5 p-6 sm:p-8">
        {isSignUp && (
          <>
            <div className="space-y-2">
              <label htmlFor="username" className="block text-sm font-medium">Username</label>
              <input id="username" name="username" className="field" autoComplete="username" required defaultValue={values.username}
                pattern="[A-Za-z0-9_]{3,20}" title="3–20 letters, numbers or underscores" />
            </div>
            <div className="space-y-2">
              <label htmlFor="displayName" className="block text-sm font-medium">Display name</label>
              <input id="displayName" name="displayName" className="field" autoComplete="name" required maxLength={50} defaultValue={values.displayName} />
            </div>
          </>
        )}
        <div className="space-y-2">
          <label htmlFor="email" className="block text-sm font-medium">Email</label>
          <input id="email" name="email" type="email" className="field" autoComplete="email" required defaultValue={values.email} />
        </div>
        <div className="space-y-2">
          <label htmlFor="password" className="block text-sm font-medium">Password</label>
          <input id="password" name="password" type="password" className="field" required minLength={6}
            autoComplete={isSignUp ? 'new-password' : 'current-password'} />
        </div>

        {error && <p role="alert" className="text-sm text-danger">{error}</p>}

        <button type="submit" className="btn-primary w-full" disabled={isPending}>
          {isPending ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {isSignUp ? 'Already have an account?' : 'New here?'}{' '}
        <button type="button" className="font-semibold text-cyan hover:underline" onClick={() => setMode(isSignUp ? 'signIn' : 'signUp')}>
          {isSignUp ? 'Sign in' : 'Create an account'}
        </button>
      </p>
    </div>
  );
}
