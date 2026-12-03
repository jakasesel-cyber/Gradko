export interface PasswordRule {
  id: 'minLength' | 'uppercase' | 'lowercase' | 'digit' | 'special';
  label: string;
  errorMessage: string;
  test: (password: string) => boolean;
}

export const PASSWORD_RULES: PasswordRule[] = [
  {
    id: 'minLength',
    label: 'Najmanj 8 znakov',
    errorMessage: 'Geslo mora vsebovati najmanj 8 znakov.',
    test: (password) => password.length >= 8,
  },
  {
    id: 'uppercase',
    label: 'Najmanj ena velika črka (A–Ž)',
    errorMessage: 'Geslo mora vsebovati najmanj eno veliko črko.',
    test: (password) => /\p{Lu}/u.test(password),
  },
  {
    id: 'lowercase',
    label: 'Najmanj ena mala črka (a–ž)',
    errorMessage: 'Geslo mora vsebovati najmanj eno malo črko.',
    test: (password) => /\p{Ll}/u.test(password),
  },
  {
    id: 'digit',
    label: 'Najmanj ena številka (0–9)',
    errorMessage: 'Geslo mora vsebovati najmanj eno številko.',
    test: (password) => /\d/.test(password),
  },
  {
    id: 'special',
    label: 'Najmanj en poseben znak (!, ?, @, #, $ ...)',
    errorMessage: 'Geslo mora vsebovati najmanj en poseben znak (!, ?, @, #, $ ...).',
    test: (password) => /[^0-9\p{L}\s]/u.test(password),
  },
];

export interface PasswordEvaluation {
  rules: Array<PasswordRule & { met: boolean }>;
  metCount: number;
  totalCount: number;
  isValid: boolean;
  firstError: string | null;
}

export function evaluatePassword(password: string): PasswordEvaluation {
  const rules = PASSWORD_RULES.map((rule) => ({
    ...rule,
    met: rule.test(password),
  }));
  const metCount = rules.filter((r) => r.met).length;
  const firstUnmet = rules.find((r) => !r.met);

  return {
    rules,
    metCount,
    totalCount: rules.length,
    isValid: metCount === rules.length,
    firstError: firstUnmet ? firstUnmet.errorMessage : null,
  };
}
