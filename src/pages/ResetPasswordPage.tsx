import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff } from 'lucide-react';
import { useGradko } from '../context/GradkoContext';
import { evaluatePassword } from '../utils/passwordValidation';
import { GradkoLogo } from '../components/brand/GradkoLogo';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { InputField } from '../components/ui/FormFields';
import { LoadingState } from '../components/ui/LoadingState';
import { PasswordStrengthChecklist } from '../components/ui/PasswordStrengthChecklist';

function readRecoveryUrlError(search: string, hash: string): string | null {
  const searchParams = new URLSearchParams(search);
  const hashClean = hash.startsWith('#') ? hash.slice(1) : hash;
  const hashParams = new URLSearchParams(hashClean);

  const errorCode =
    searchParams.get('error_code') ||
    hashParams.get('error_code') ||
    searchParams.get('error') ||
    hashParams.get('error');

  if (!errorCode) return null;

  const lower = errorCode.toLowerCase();
  if (lower.includes('expired') || lower.includes('otp_expired')) {
    return 'Povezava za ponastavitev gesla je potekla ali pa je bila že uporabljena. Zahtevajte novo povezavo na strani za prijavo.';
  }
  return 'Povezava za ponastavitev gesla ni veljavna ali pa je bila že uporabljena. Zahtevajte novo povezavo na strani za prijavo.';
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { session, isPasswordRecovery, isLoadingAuth, updatePassword, logout } = useGradko();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [globalError, setGlobalError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [waitingForTokenExchange, setWaitingForTokenExchange] = useState(() => {
    const hasCode = new URLSearchParams(window.location.search).has('code');
    const hasHashToken = window.location.hash.includes('access_token=');
    return hasCode || hasHashToken;
  });

  const urlError = useMemo(
    () => readRecoveryUrlError(location.search, location.hash),
    [location.search, location.hash],
  );

  useEffect(() => {
    if (!waitingForTokenExchange) return;
    if (session || isPasswordRecovery || urlError) {
      setWaitingForTokenExchange(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setWaitingForTokenExchange(false);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [waitingForTokenExchange, session, isPasswordRecovery, urlError]);

  const passwordEval = useMemo(() => evaluatePassword(password), [password]);
  const passwordsMatch =
    password.length > 0 && confirmPassword.length > 0 && password === confirmPassword;
  const showLiveMismatch =
    confirmPassword.length > 0 && confirmPassword !== password;

  const hasValidRecoverySession = !urlError && (isPasswordRecovery || Boolean(session));
  const canSubmit = passwordEval.isValid && passwordsMatch && !submitting && !successMessage;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setConfirmError('');
    setGlobalError('');

    if (!passwordEval.isValid) {
      setPasswordError(
        passwordEval.firstError ?? 'Geslo ne izpolnjuje vseh varnostnih zahtev.',
      );
      return;
    }

    if (!confirmPassword || confirmPassword !== password) {
      setConfirmError('Gesli se ne ujemata.');
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(password);
      setSuccessMessage(
        'Geslo je bilo uspešno spremenjeno. Zaključujemo obnovitveno sejo in vas preusmerjamo na prijavo ...',
      );
      await logout();
      window.setTimeout(() => {
        navigate('/prijava', { replace: true });
      }, 1500);
    } catch (err) {
      setGlobalError(
        err instanceof Error
          ? err.message
          : 'Sprememba gesla trenutno ni mogoča. Poskusite znova.',
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col justify-center items-center p-gutter-md sm:p-gutter-lg">
      <main className="w-full max-w-[460px] flex flex-col gap-gutter-lg">
        {/* Logotip */}
        <div className="flex flex-col items-center gap-gutter-sm text-center">
          <GradkoLogo size="lg" />
          <p className="font-body text-body-md text-on-surface-muted">
            Digitalni gradbeni dnevnik
          </p>
        </div>

        <Card padding="xl" className="flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-sm">
            <h1 className="font-headline text-headline-md text-on-surface">
              Ponastavitev gesla
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Nastavite novo varno geslo za dostop do svojega računa Gradko.
            </p>
          </header>

          {isLoadingAuth || waitingForTokenExchange ? (
            <LoadingState message="Preverjanje povezave za ponastavitev gesla ..." />
          ) : !hasValidRecoverySession ? (
            <div className="flex flex-col gap-gutter-md">
              <AlertBanner
                tone="error"
                title="Povezava ni veljavna"
                message={
                  urlError ??
                  'Povezava za ponastavitev gesla je neveljavna, potekla ali pa je bila že uporabljena. Na prijavni strani lahko zahtevate novo povezavo.'
                }
              />
              <Link
                to="/prijava"
                className="inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-[44px] rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors duration-state-change"
              >
                Nazaj na prijavo
              </Link>
            </div>
          ) : (
            <>
              {globalError && (
                <AlertBanner
                  tone="error"
                  title="Ponastavitev gesla ni uspela"
                  message={globalError}
                />
              )}

              {successMessage && (
                <AlertBanner
                  tone="success"
                  title="Geslo je spremenjeno"
                  message={successMessage}
                />
              )}

              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
                <div className="flex flex-col gap-gutter-sm">
                  <InputField
                    label="Novo geslo"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Vnesite novo varno geslo"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    error={passwordError}
                    disabled={submitting || Boolean(successMessage)}
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Skrij novo geslo' : 'Prikaži novo geslo'}
                        className="p-1 rounded-lg text-on-surface-muted hover:text-on-surface"
                      >
                        {showPassword ? (
                          <EyeOff className="w-5 h-5" aria-hidden="true" />
                        ) : (
                          <Eye className="w-5 h-5" aria-hidden="true" />
                        )}
                      </button>
                    }
                  />

                  <PasswordStrengthChecklist password={password} />
                </div>

                <div className="flex flex-col gap-1">
                  <InputField
                    label="Potrditev novega gesla"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Ponovite novo geslo"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (confirmError) setConfirmError('');
                    }}
                    error={
                      confirmError ||
                      (showLiveMismatch ? 'Gesli se ne ujemata.' : undefined)
                    }
                    disabled={submitting || Boolean(successMessage)}
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword
                            ? 'Skrij potrditev novega gesla'
                            : 'Prikaži potrditev novega gesla'
                        }
                        className="p-1 rounded-lg text-on-surface-muted hover:text-on-surface"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-5 h-5" aria-hidden="true" />
                        ) : (
                          <Eye className="w-5 h-5" aria-hidden="true" />
                        )}
                      </button>
                    }
                  />
                  {passwordsMatch && !confirmError && (
                    <p className="flex items-center gap-1 font-body text-body-sm text-success">
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Gesli se ujemata.</span>
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  fullWidth
                  disabled={!canSubmit}
                  loading={submitting}
                  loadingText="Shranjevanje novega gesla ..."
                  className="mt-gutter-sm"
                >
                  Spremeni geslo
                </Button>
              </form>
            </>
          )}

          <footer className="pt-gutter-md border-t border-outline text-center">
            <Link
              to="/prijava"
              className="font-label text-label-lg text-primary hover:text-primary-hover"
            >
              Nazaj na prijavo
            </Link>
          </footer>
        </Card>
      </main>
    </div>
  );
}
