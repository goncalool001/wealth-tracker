import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Sparkles, PieChart, Target, AlertCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/common/Button';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { FullScreenLoader } from '@/components/common/FullScreenLoader';
import { ROUTES } from '@/constants/routes';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 18 18" className="h-[18px] w-[18px]" aria-hidden>
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.859-3.048.859-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.705a5.41 5.41 0 0 1 0-3.41V4.963H.957a9.01 9.01 0 0 0 0 8.074l3.007-2.332Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.963L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z"
      />
    </svg>
  );
}

// The user closed or re-opened the popup themselves — not worth an error banner.
const DISMISSED_CODES = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request']);

// Setup problems that need a specific hint rather than "try again".
const ERROR_KEYS = {
  'auth/unauthorized-domain': 'login.errors.unauthorizedDomain',
  'auth/operation-not-allowed': 'login.errors.operationNotAllowed',
  'auth/popup-blocked': 'login.errors.popupBlocked',
  'auth/network-request-failed': 'login.errors.network',
} as const;

const errorKeyFor = (code: string) =>
  code in ERROR_KEYS ? ERROR_KEYS[code as keyof typeof ERROR_KEYS] : null;

const FEATURES = [
  { icon: Sparkles, key: 'login.features.networth' as const },
  { icon: PieChart, key: 'login.features.portfolio' as const },
  { icon: Target, key: 'login.features.goals' as const },
];

export function LoginPage() {
  const { t } = useTranslation();
  const { status, isAuthenticated, isConfigured, signInWithGoogle, signInDemo } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === 'loading') return <FullScreenLoader />;
  if (isAuthenticated) return <Navigate to={ROUTES.dashboard} replace />;

  const handleSignIn = async () => {
    setError(null);
    setSubmitting(true);
    try {
      if (isConfigured) {
        await signInWithGoogle();
      } else {
        await signInDemo();
      }
    } catch (err) {
      setSubmitting(false);
      const code = (err as { code?: unknown } | null)?.code;
      const codeStr = typeof code === 'string' ? code : 'unknown';
      console.error('[auth] sign-in failed:', codeStr, err);
      if (DISMISSED_CODES.has(codeStr)) return;
      const key = errorKeyFor(codeStr);
      setError(key ? t(key) : `${t('login.error')} (${codeStr})`);
    }
  };

  return (
    <div className="flex min-h-screen bg-bg">
      {/* Brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-primary p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              'radial-gradient(60% 60% at 20% 10%, rgba(255,255,255,0.25), transparent), radial-gradient(50% 50% at 90% 90%, rgba(255,255,255,0.18), transparent)',
          }}
        />
        <div className="relative">
          <Logo className="[&_span:last-child]:text-white" />
        </div>
        <div className="relative space-y-6">
          <h2 className="max-w-sm text-3xl font-bold leading-tight">{t('login.subtitle')}</h2>
          <ul className="space-y-4">
            {FEATURES.map(({ icon: Icon, key }) => (
              <li key={key} className="flex items-center gap-3 text-white/90">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                {t(key)}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/70">{t('app.tagline')}</p>
      </div>

      {/* Sign-in panel */}
      <div className="relative flex w-full flex-col items-center justify-center px-6 lg:w-1/2">
        <div className="absolute right-4 top-4 flex items-center gap-2">
          <LanguageSelector />
          <ThemeToggle />
        </div>

        <div className="w-full max-w-sm animate-slide-up">
          <div className="mb-8 flex flex-col items-center text-center lg:hidden">
            <Logo withText={false} className="mb-4" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-content">{t('login.welcome')}</h1>
          <p className="mt-2 text-sm text-content-muted">{t('login.subtitle')}</p>

          <div className="mt-8">
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              loading={submitting}
              onClick={handleSignIn}
            >
              {!submitting && (isConfigured ? <GoogleIcon /> : <Sparkles className="h-[18px] w-[18px]" />)}
              {isConfigured ? t('login.google') : t('login.demo')}
            </Button>

            {!isConfigured && (
              <p className="mt-3 text-xs leading-relaxed text-content-subtle">{t('login.demoHint')}</p>
            )}

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-negative/10 px-3 py-2.5 text-sm text-negative">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
