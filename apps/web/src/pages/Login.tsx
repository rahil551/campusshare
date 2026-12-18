import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isCollegeEmail, signInWithEmail, SignInError, startGoogleLogin } from '../api/auth';
import { COLLEGE_DOMAIN, COLLEGE_NAME } from '../constants';
import Logo from '../components/Logo';

// Errors the BFF can send back in the URL after Google sign-in: /login?error=domain
const REDIRECT_ERRORS: Record<string, string> = {
  domain: `That Google account isn't an ${COLLEGE_NAME} account. Use your @${COLLEGE_DOMAIN} email.`,
  cancelled: "Sign-in was cancelled. Try again when you're ready.",
  failed: 'Sign-in failed. Please try again.',
};

const SIGN_IN_ERRORS: Record<SignInError['reason'], string> = {
  domain: `Use your college email ending in @${COLLEGE_DOMAIN}.`,
  credentials: 'Wrong email or password.',
  failed: 'Sign-in failed. Please try again.',
};

const input =
  'w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-base shadow-sm outline-none transition-colors focus:border-blue-700 focus:ring-2 focus:ring-blue-700/20 aria-[invalid=true]:border-red-600 aria-[invalid=true]:focus:ring-red-600/20';

export default function Login() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const redirectError = REDIRECT_ERRORS[params.get('error') ?? ''];

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  function enterApp() {
    // Forget anything cached for the previous user before showing the app.
    queryClient.clear();
    navigate('/', { replace: true });
  }

  const emailSignIn = useMutation({
    mutationFn: (vars: { email: string; password: string }) => signInWithEmail(vars.email, vars.password),
    onSuccess: enterApp,
  });

  function submit() {
    emailSignIn.reset();
    const nextEmailError = !email.trim()
      ? 'Enter your college email.'
      : !isCollegeEmail(email)
        ? SIGN_IN_ERRORS.domain
        : '';
    const nextPasswordError = password ? '' : 'Enter your password.';
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    if (nextEmailError || nextPasswordError) return;
    emailSignIn.mutate({ email: email.trim(), password });
  }

  const failure =
    emailSignIn.error instanceof SignInError
      ? SIGN_IN_ERRORS[emailSignIn.error.reason]
      : emailSignIn.isError
        ? SIGN_IN_ERRORS.failed
        : '';
  const busy = emailSignIn.isPending;

  return (
    <div className="grid min-h-screen bg-white text-gray-900 lg:grid-cols-2">
      {/* Brand panel: large screens only */}
      <aside className="relative hidden overflow-hidden bg-blue-800 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:24px_24px]"
        />
        <div aria-hidden="true" className="absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-blue-600/60 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <Logo className="h-10 w-10" inverted />
          <span className="text-xl font-semibold text-white">CampusShare</span>
        </div>
        <div className="relative">
          <p className="max-w-md text-4xl leading-tight font-semibold text-white">Study smarter, together.</p>
          <p className="mt-4 text-sm text-blue-100">{COLLEGE_NAME}</p>
        </div>
      </aside>

      {/* Sign-in form */}
      <main className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2.5 lg:hidden">
            <Logo />
            <span className="text-lg font-semibold">CampusShare</span>
          </div>

          <h1 className="mt-8 text-3xl font-semibold tracking-tight lg:mt-0">Welcome back</h1>
          <p className="mt-2 text-gray-600">Sign in with your college account.</p>

          {(redirectError || failure) && (
            <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {failure || redirectError}
            </div>
          )}

          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            className="mt-8"
          >
            <fieldset disabled={busy} className="space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-sm font-medium">College email</label>
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={!!emailError}
                  aria-describedby="email-error"
                  className={input}
                />
                {emailError && <p id="email-error" className="text-sm text-red-700">{emailError}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-sm font-medium">Password</label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={!!passwordError}
                    aria-describedby="password-error"
                    className={`${input} pr-16`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex min-w-14 items-center justify-center rounded-r-lg px-3 text-sm font-medium text-blue-700 hover:text-blue-900"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {passwordError && <p id="password-error" className="text-sm text-red-700">{passwordError}</p>}
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-blue-700 px-4 py-3 font-medium text-white shadow-sm transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60"
              >
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </fieldset>
          </form>

          <div className="my-7 flex items-center gap-4 text-sm text-gray-500" aria-hidden="true">
            <span className="h-px flex-1 bg-gray-200" />
            or
            <span className="h-px flex-1 bg-gray-200" />
          </div>

          <button
            type="button"
            onClick={() => startGoogleLogin(enterApp)}
            disabled={busy}
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-gray-300 bg-white px-4 py-3 font-medium shadow-sm transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60"
          >
            <GoogleMark />
            Continue with Google
          </button>
        </div>
      </main>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
