import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  GOOGLE_LOGIN_URL,
  isEmail,
  requestEmailCode,
  signInWithEmail,
  SignInError,
  startGoogleLogin,
  startFacultyDemo,
  verifyEmailCode,
} from '../api/auth';
import { getMe } from '../api/me';
import { LIVE } from '../api/mode';
import Logo from '../components/Logo';
import { AlertIcon, EyeIcon } from '../components/icons';
import { ui } from '../ui';

// Errors the BFF sends back after Google sign-in, as /login?error=<code>
// (wording from the team's sign-in guide). Unknown codes show the general message.
const REDIRECT_ERRORS: Record<string, string> = {
  college: 'Only verified college emails can sign in. Use your college Google account.',
  expired: 'Your sign-in timed out. Please try again.',
  failed: "Sign-in didn't work. Please try again.",
};

const SIGN_IN_ERRORS: Record<SignInError['reason'], string> = {
  college: "Your college isn't on CampusShare yet. Check that you used your college email.",
  credentials: 'Wrong email or password.',
  failed: 'Sign-in failed. Please try again.',
};

export default function Login() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const errorCode = params.get('error');
  const redirectError = errorCode ? (REDIRECT_ERRORS[errorCode] ?? REDIRECT_ERRORS.failed) : '';
  const me = useQuery({ queryKey: ['me'], queryFn: getMe });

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
      : !isEmail(email)
        ? 'Enter a full email address.'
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

  // Already signed in: go to the app.
  if (me.data) return <Navigate to="/" replace />;

  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1.05fr_1fr]">
      <BrandPanel />

      <main className="flex items-center justify-center px-5 py-12 sm:px-12">
        <div className="w-full max-w-[400px]">
          <div className="flex items-center gap-2.5 lg:hidden">
            <Logo />
            <span className="text-lg font-extrabold tracking-tight">CampusShare</span>
          </div>

          <h1 className="mt-10 text-[34px] leading-tight font-extrabold tracking-tight lg:mt-0">Welcome back</h1>
          <p className="mt-2 text-muted">
            {LIVE
              ? 'Use your college Google account, or get a sign-in code by email.'
              : 'Sign in with your college account.'}
          </p>

          {(redirectError || failure) && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-3 rounded-[20px] border-[1.5px] border-pink-ink bg-pink px-4 py-3 text-sm font-medium text-pink-ink"
            >
              <AlertIcon className="mt-px h-5 w-5 shrink-0" />
              {failure || redirectError}
            </div>
          )}

          {/* Email + password exists only in mock mode: the backend has no password sign-in. */}
          {!LIVE && (
          <>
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
                <label htmlFor="email" className={ui.label}>College email</label>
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
                  className={ui.input}
                />
                {emailError && <p id="email-error" className={ui.error}>{emailError}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className={ui.label}>Password</label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={!!passwordError}
                    aria-describedby="password-error"
                    className={`${ui.inputBase} min-h-11 rounded-2xl py-2.5 pr-24 pl-4 text-base`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className={`absolute top-1/2 right-1.5 flex min-h-9 -translate-y-1/2 items-center gap-1.5 rounded-full px-3 text-sm font-bold hover:bg-mist ${ui.focus}`}
                  >
                    <EyeIcon className="h-4 w-4" />
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {passwordError && <p id="password-error" className={ui.error}>{passwordError}</p>}
              </div>

              <button type="submit" className={`${ui.primary} w-full`}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </fieldset>
          </form>
          <button
            type="button"
            disabled={busy}
            className={`${ui.outline} mt-3 w-full`}
            onClick={() => {
              startFacultyDemo();
              enterApp();
            }}
          >
            Try faculty demo
          </button>

          <div className="my-7 flex items-center gap-4 text-sm font-medium text-muted" aria-hidden="true">
            <span className="h-[1.5px] flex-1 bg-ink/15" />
            or
            <span className="h-[1.5px] flex-1 bg-ink/15" />
          </div>

          </>
          )}

          {LIVE ? (
            <>
              {/* A real link, never fetch: Google sign-in needs a full-page redirect. */}
              <a href={GOOGLE_LOGIN_URL} className={`${ui.primary} mt-8 w-full`}>
                <GoogleMark />
                Continue with Google
              </a>

              <div className="my-7 flex items-center gap-4 text-sm font-medium text-muted" aria-hidden="true">
                <span className="h-[1.5px] flex-1 bg-ink/15" />
                or use your college email
                <span className="h-[1.5px] flex-1 bg-ink/15" />
              </div>

              <EmailCodeSignIn onSignedIn={enterApp} />
            </>
          ) : (
            <button
              type="button"
              onClick={() => startGoogleLogin(enterApp)}
              disabled={busy}
              className={`${ui.outline} w-full`}
            >
              <GoogleMark />
              Continue with Google
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

// Sign-in for colleges without Google: we email a 6-digit code to the college address.
function EmailCodeSignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [error, setError] = useState('');
  const [resendIn, setResendIn] = useState(0);

  // Countdown for the "Resend code" button (the server allows one code a minute)
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const send = useMutation({
    mutationFn: (address: string) => requestEmailCode(address),
    onSuccess: () => {
      setStep('code');
      setCode('');
      setError('');
      setResendIn(60);
    },
    onError: (e) => setError((e as Error).message),
  });

  const verify = useMutation({
    mutationFn: (vars: { email: string; code: string }) => verifyEmailCode(vars.email, vars.code),
    onSuccess: onSignedIn,
    onError: (e) => setError((e as Error).message),
  });

  const busy = send.isPending || verify.isPending;

  function submitEmail() {
    const address = email.trim();
    if (!address) return setError('Enter your college email.');
    if (!isEmail(address)) return setError('Enter a full email address.');
    setError('');
    send.mutate(address);
  }

  function submitCode() {
    if (!/^\d{6}$/.test(code)) return setError('Enter the 6-digit code from the email.');
    setError('');
    verify.mutate({ email: email.trim(), code });
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (step === 'email') submitEmail();
        else submitCode();
      }}
    >
      <fieldset disabled={busy} className="space-y-5">
        {step === 'email' ? (
          <div className="space-y-1.5">
            <label htmlFor="code-email" className={ui.label}>College email</label>
            <input
              id="code-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!error}
              aria-describedby="code-error"
              className={ui.input}
            />
          </div>
        ) : (
          <div className="space-y-1.5">
            <p className="text-sm text-muted">
              We sent a 6-digit code to <strong className="text-ink">{email.trim()}</strong>. It expires in 10 minutes.
            </p>
            <label htmlFor="code-input" className={ui.label}>Code</label>
            <input
              id="code-input"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              aria-invalid={!!error}
              aria-describedby="code-error"
              className={`${ui.input} tracking-[0.4em]`}
            />
          </div>
        )}

        {error && (
          <p id="code-error" role="alert" className={ui.error}>
            {error}
          </p>
        )}

        <button type="submit" className={`${ui.outline} w-full`}>
          {step === 'email'
            ? send.isPending
              ? 'Sending…'
              : 'Email me a code'
            : verify.isPending
              ? 'Checking…'
              : 'Sign in'}
        </button>

        {step === 'code' && (
          <div className="flex justify-between text-sm font-bold">
            <button
              type="button"
              onClick={() => send.mutate(email.trim())}
              disabled={resendIn > 0}
              className={`underline disabled:text-muted disabled:no-underline ${ui.focus}`}
            >
              {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setCode('');
                setError('');
              }}
              className={`underline ${ui.focus}`}
            >
              Use a different email
            </button>
          </div>
        )}
      </fieldset>
    </form>
  );
}

// Left half on large screens: a fanned stack of note cards in the brand colours.
function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
      <div className="flex items-center gap-3">
        <Logo className="h-10 w-10" inverted />
        <span className="text-xl font-extrabold tracking-tight">CampusShare</span>
      </div>

      {/* Back cards keep their text near the top; the front card sits lower and only
          covers their empty lower halves, so every title stays readable. */}
      <div aria-hidden="true" className="relative mx-auto h-[390px] w-full max-w-[430px]">
        <DeckCard
          className="top-2 left-0 w-[205px] -rotate-[8deg] bg-pink text-pink-ink"
          pill="bg-pink-ink text-pink"
          subject="Mathematics"
          title="Linear algebra problem set"
        />
        <DeckCard
          className="top-0 right-0 w-[205px] rotate-[7deg] bg-mint text-emerald-ink"
          pill="bg-emerald-ink text-mint"
          subject="DBMS"
          title="Normalization notes"
        />
        <DeckCard
          className="top-[150px] left-1/2 w-[240px] -translate-x-1/2 -rotate-1 bg-emerald text-emerald-ink"
          pill="bg-emerald-ink text-[#d6f5e6]"
          subject="Operating Systems"
          title="OS scheduling cheat sheet"
          meta="21 downloads this week"
        />
      </div>

      <div>
        <p className="max-w-md text-[44px] leading-[1.05] font-extrabold tracking-tight">
          Study smarter,
          <br />
          <span className="text-emerald">together.</span>
        </p>
      </div>
    </aside>
  );
}

function DeckCard({
  className,
  pill,
  subject,
  title,
  meta,
}: {
  className: string;
  pill: string;
  subject: string;
  title: string;
  meta?: string;
}) {
  return (
    <div className={`absolute flex h-[230px] flex-col rounded-[28px] border-[1.5px] border-ink p-5 ${className}`}>
      <span className={`self-start rounded-full px-3 py-1 text-xs font-bold ${pill}`}>{subject}</span>
      <p className={`text-[21px] leading-[1.1] font-extrabold ${meta ? 'mt-auto' : 'mt-3'}`}>{title}</p>
      {meta && <p className="mt-3 text-[13px] font-bold tabular-nums">{meta}</p>}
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