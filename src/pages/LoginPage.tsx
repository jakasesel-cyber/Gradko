import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useGradko } from '../context/GradkoContext';
import { GradkoLogo } from '../components/brand/GradkoLogo';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { InputField } from '../components/ui/FormFields';

export function LoginPage() {
  const navigate = useNavigate();
  const { login, requestPasswordReset } = useGradko();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [globalError, setGlobalError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [resetCooldownSec, setResetCooldownSec] = useState(0);

  useEffect(() => {
    if (resetCooldownSec <= 0) return;
    const timer = window.setTimeout(() => {
      setResetCooldownSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resetCooldownSec]);

  const handleForgotPassword = async () => {
    if (resettingPassword || resetCooldownSec > 0) return;
    setEmailError('');
    setGlobalError('');
    setInfoMessage('');

    const trimmedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      setEmailError('Za ponastavitev gesla najprej vnesite veljaven e-poštni naslov.');
      return;
    }

    setResettingPassword(true);
    try {
      const msg = await requestPasswordReset(trimmedEmail);
      setInfoMessage(msg);
      setResetCooldownSec(30);
    } catch (err) {
      setGlobalError(
        err instanceof Error
          ? err.message
          : 'Pošiljanje povezave za ponastavitev gesla ni uspelo.',
      );
    } finally {
      setResettingPassword(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setPasswordError('');
    setGlobalError('');
    setInfoMessage('');

    const trimmedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let isValid = true;

    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      setEmailError('Vnesite veljaven e-poštni naslov.');
      isValid = false;
    }

    if (!password || password.length < 6) {
      setPasswordError('Geslo mora vsebovati vsaj 6 znakov.');
      isValid = false;
    }

    if (!isValid) {
      setGlobalError('Preverite označena polja in poskusite znova.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: trimmedEmail, password });
      navigate('/nadzorna-plosca');
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : 'Prijava trenutno ni mogoča. Poskusite znova.',
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col justify-center items-center p-gutter-md sm:p-gutter-lg">
      <main className="w-full max-w-[440px] flex flex-col gap-gutter-lg">
        {/* Logotip */}
        <div className="flex flex-col items-center gap-gutter-sm text-center">
          <GradkoLogo size="lg" />
          <p className="font-body text-body-md text-on-surface-muted">
            Digitalni gradbeni dnevnik
          </p>
        </div>

        {/* Kartica za prijavo */}
        <Card padding="xl" className="flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-sm">
            <h1 className="font-headline text-headline-md text-on-surface">
              Prijava v sistem
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Vnesite svoje podatke za dostop do gradbišč in dnevnih poročil.
            </p>
          </header>

          {globalError && (
            <AlertBanner
              tone="error"
              title="Prijava ni uspela"
              message={globalError}
            />
          )}

          {infoMessage && (
            <AlertBanner
              tone="info"
              message={infoMessage}
              onClose={() => setInfoMessage('')}
            />
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
            <InputField
              label="E-poštni naslov"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="ime.priimek@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={emailError}
            />

            <InputField
              label="Geslo"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Vnesite geslo"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={passwordError}
              headerRight={
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={resettingPassword || resetCooldownSec > 0}
                  className="font-label text-label-md text-primary hover:text-primary-hover disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded"
                >
                  {resettingPassword
                    ? 'Pošiljanje ...'
                    : resetCooldownSec > 0
                      ? `Počakajte (${resetCooldownSec} s)`
                      : 'Pozabljeno geslo?'}
                </button>
              }
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Prikaži ali skrij geslo"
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

            <Button
              type="submit"
              fullWidth
              loading={submitting}
              loadingText="Prijavljanje ..."
              className="mt-gutter-sm"
            >
              Prijava
            </Button>
          </form>

          <footer className="pt-gutter-md border-t border-outline text-center">
            <p className="font-body text-body-sm text-on-surface-muted">
              Še nimate računa?
              <Link
                to="/registracija"
                className="font-label text-label-lg text-primary hover:text-primary-hover ml-1"
              >
                Registracija
              </Link>
            </p>
          </footer>
        </Card>

        <p className="font-body text-body-sm text-on-surface-muted text-center">
          Podpora za gradbišča: podpora@gradko.si
        </p>
      </main>
    </div>
  );
}
