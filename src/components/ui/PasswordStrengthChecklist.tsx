import { useMemo } from 'react';
import { Check, Circle } from 'lucide-react';
import { evaluatePassword } from '../../utils/passwordValidation';

interface PasswordStrengthChecklistProps {
  password: string;
}

export function PasswordStrengthChecklist({ password }: PasswordStrengthChecklistProps) {
  const passwordEval = useMemo(() => evaluatePassword(password), [password]);

  const strengthPercent = Math.round(
    (passwordEval.metCount / passwordEval.totalCount) * 100,
  );

  const strengthColorClass =
    passwordEval.metCount <= 2
      ? 'bg-error'
      : passwordEval.metCount < passwordEval.totalCount
        ? 'bg-warning'
        : 'bg-success';

  const strengthLabel =
    password.length === 0
      ? 'Vnesite geslo'
      : passwordEval.metCount <= 2
        ? 'Šibko geslo'
        : passwordEval.metCount < passwordEval.totalCount
          ? 'Srednje geslo'
          : 'Močno geslo';

  return (
    <div className="rounded-lg border border-outline bg-surface-subtle p-gutter-sm flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between gap-gutter-sm">
        <span className="font-label text-label-md text-on-surface-subtle">
          {strengthLabel}
        </span>
        <span className="font-label text-label-md text-on-surface-muted tabular-nums">
          {passwordEval.metCount}/{passwordEval.totalCount}
        </span>
      </div>

      <div
        className="h-1.5 w-full rounded-full bg-surface-variant overflow-hidden"
        role="progressbar"
        aria-valuenow={passwordEval.metCount}
        aria-valuemin={0}
        aria-valuemax={passwordEval.totalCount}
        aria-label="Izpolnjenost zahtev za geslo"
      >
        <div
          className={`h-full transition-all duration-state-change ${strengthColorClass}`}
          style={{ width: `${strengthPercent}%` }}
        />
      </div>

      <ul className="flex flex-col gap-1" aria-label="Zahteve za geslo">
        {passwordEval.rules.map((rule) => (
          <li
            key={rule.id}
            className={`flex items-center gap-gutter-sm font-body text-body-sm ${
              rule.met ? 'text-success' : 'text-on-surface-muted'
            }`}
          >
            {rule.met ? (
              <Check className="w-4 h-4 shrink-0 text-success" aria-hidden="true" />
            ) : (
              <Circle className="w-4 h-4 shrink-0 text-outline-strong" aria-hidden="true" />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
