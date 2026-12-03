import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff } from 'lucide-react';
import { useGradko } from '../context/GradkoContext';
import { evaluatePassword } from '../utils/passwordValidation';
import { GradkoLogo } from '../components/brand/GradkoLogo';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { InputField } from '../components/ui/FormFields';
import { PasswordStrengthChecklist } from '../components/ui/PasswordStrengthChecklist';

interface RegisterErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useGradko();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [globalError, setGlobalError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const passwordEval = useMemo(() => evaluatePassword(password), [password]);
  const passwordsMatch =
    password.length > 0 && confirmPassword.length > 0 && password === confirmPassword;
  const showLiveMismatch =
    confirmPassword.length > 0 && confirmPassword !== password;

  const canSubmit =
    fullName.trim().length >= 3 &&
    EMAIL_REGEX.test(email.trim()) &&
    passwordEval.isValid &&
    passwordsMatch &&
    !submitting;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setGlobalError('');
    setSuccessMessage('');
    const nextErrors: RegisterErrors = {};

    if (fullName.trim().length < 3) {
      nextErrors.fullName = 'Vnesite ime in priimek (najmanj 3 znake).';
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Vnesite veljaven e-poštni naslov.';
    }
    if (!passwordEval.isValid) {
      nextErrors.password =
        passwordEval.firstError ?? 'Geslo ne izpolnjuje vseh varnostnih zahtev.';
    }
    if (!confirmPassword || confirmPassword !== password) {
      nextErrors.confirmPassword = 'Gesli se ne ujemata.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await register({
        fullName: fullName.trim(),
        email: trimmedEmail,
        password,
      });

      if (result.requiresEmailConfirmation) {
        setSuccessMessage(
          'Račun je ustvarjen. Na vaš e-poštni naslov smo poslali potrditveno povezavo. Po potrditvi se lahko prijavite.',
        );
      } else {
        setSuccessMessage('Preusmerjanje na nadzorno ploščo ...');
        window.setTimeout(() => {
          navigate('/nadzorna-plosca');
        }, 650);
      }
    } catch (err) {
      setGlobalError(
        err instanceof Error
          ? err.message
          : 'Registracija trenutno ni mogoča. Poskusite znova.',
      );
    } finally {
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

        {/* Kartica za registracijo */}
        <Card padding="xl" className="flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-sm">
            <h1 className="font-headline text-headline-md text-on-surface">
              Ustvarite nov račun
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Registrirajte se kot vodja gradbišča ali nadzorni inženir.
            </p>
          </header>

          {globalError && (
            <AlertBanner
              tone="error"
              title="Registracija ni uspela"
              message={globalError}
            />
          )}

          {successMessage && (
            <AlertBanner
              tone="success"
              title="Račun je ustvarjen"
              message={successMessage}
            />
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
            <InputField
              label="Ime in priimek"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Ime Priimek"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
              }}
              error={errors.fullName}
            />

            <InputField
              label="E-poštni naslov"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="ime.priimek@gmail.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              error={errors.email}
            />

            <div className="flex flex-col gap-gutter-sm">
              <InputField
                label="Geslo"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Vnesite varno geslo"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                }}
                error={errors.password}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Skrij geslo' : 'Prikaži geslo'}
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

              {/* Vizualni indikator izpolnjevanja zahtev */}
              <PasswordStrengthChecklist password={password} />
            </div>

            <div className="flex flex-col gap-1">
              <InputField
                label="Potrditev gesla"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Ponovite geslo"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errors.confirmPassword) {
                    setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                  }
                }}
                error={
                  errors.confirmPassword ||
                  (showLiveMismatch ? 'Gesli se ne ujemata.' : undefined)
                }
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? 'Skrij potrditveno geslo' : 'Prikaži potrditveno geslo'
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
              {passwordsMatch && !errors.confirmPassword && (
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
              loadingText="Ustvarjanje računa ..."
              className="mt-gutter-sm"
            >
              Ustvari račun
            </Button>
          </form>

          <footer className="pt-gutter-md border-t border-outline text-center">
            <p className="font-body text-body-sm text-on-surface-muted">
              Že imate račun?
              <Link
                to="/prijava"
                className="font-label text-label-lg text-primary hover:text-primary-hover ml-1"
              >
                Prijava
              </Link>
            </p>
          </footer>
        </Card>
      </main>
    </div>
  );
}
