import type { AuthChangeEvent, User } from '@supabase/supabase-js';
import type {
  LoginCredentials,
  RegisterPayload,
  RegisterResult,
  UserSession,
} from '../types/gradko';
import { supabase } from '../utils/supabase';
import { evaluatePassword } from '../utils/passwordValidation';

export interface AuthService {
  getSession(): Promise<UserSession | null>;
  onAuthStateChange(
    callback: (session: UserSession | null, event: AuthChangeEvent) => void,
  ): () => void;
  login(credentials: LoginCredentials): Promise<UserSession>;
  register(payload: RegisterPayload): Promise<RegisterResult>;
  logout(): Promise<void>;
  requestPasswordReset(email: string): Promise<string>;
  updatePassword(newPassword: string): Promise<void>;
}

function mapUserToSession(user: User): UserSession {
  const meta = user.user_metadata ?? {};
  const email = user.email ?? '';
  const fallbackName = email ? email.split('@')[0] : 'Uporabnik';

  return {
    id: user.id,
    fullName:
      typeof meta.full_name === 'string' && meta.full_name.trim()
        ? meta.full_name.trim()
        : fallbackName,
    email,
    role: 'Vodja gradbišča',
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Napačen e-poštni naslov ali geslo.';
  }
  if (lower.includes('email not confirmed')) {
    return 'E-poštni naslov še ni potrjen. Preverite svoj e-poštni predal.';
  }
  if (lower.includes('user already registered')) {
    return 'Uporabnik s tem e-poštnim naslovom je že registriran.';
  }
  if (lower.includes('password should be at least') || lower.includes('weak_password')) {
    return 'Geslo ne izpolnjuje vseh varnostnih zahtev (najmanj 8 znakov, velika in mala črka, številka ter poseben znak).';
  }
  if (
    lower.includes('same_password') ||
    lower.includes('different from the old password')
  ) {
    return 'Novo geslo se mora razlikovati od prejšnjega gesla.';
  }
  if (lower.includes('auth session missing') || lower.includes('session_not_found')) {
    return 'Obnovitvena seja je potekla ali ni veljavna. Zahtevajte novo povezavo za ponastavitev gesla.';
  }
  if (lower.includes('email rate limit')) {
    return 'Dosežena je začasna omejitev pošiljanja potrditvenih e-poštnih sporočil v Supabase. Počakajte nekaj minut in poskusite znova.';
  }
  if (lower.includes('rate limit') || lower.includes('you can only request this after')) {
    return 'Preveč poskusov v kratkem času. Počakajte nekaj trenutkov in poskusite znova.';
  }
  return message;
}

class SupabaseAuthService implements AuthService {
  async getSession(): Promise<UserSession | null> {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user) {
      return null;
    }
    return mapUserToSession(data.session.user);
  }

  onAuthStateChange(
    callback: (session: UserSession | null, event: AuthChangeEvent) => void,
  ): () => void {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      callback(session?.user ? mapUserToSession(session.user) : null, event);
    });

    return () => {
      subscription.unsubscribe();
    };
  }

  async login(credentials: LoginCredentials): Promise<UserSession> {
    const normalizedEmail = credentials.email.trim().toLowerCase();
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      throw new Error('Vnesite veljaven e-poštni naslov.');
    }
    if (!credentials.password || credentials.password.length < 6) {
      throw new Error('Geslo mora vsebovati vsaj 6 znakov.');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: credentials.password,
    });

    if (error || !data.user) {
      throw new Error(
        error ? translateAuthError(error.message) : 'Prijava ni uspela. Poskusite znova.',
      );
    }

    return mapUserToSession(data.user);
  }

  async register(payload: RegisterPayload): Promise<RegisterResult> {
    const trimmedName = payload.fullName.trim();
    const normalizedEmail = payload.email.trim().toLowerCase();

    if (trimmedName.length < 3) {
      throw new Error('Vnesite ime in priimek.');
    }
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      throw new Error('Vnesite veljaven e-poštni naslov.');
    }
    const passwordEval = evaluatePassword(payload.password ?? '');
    if (!passwordEval.isValid) {
      throw new Error(
        passwordEval.firstError ?? 'Geslo ne izpolnjuje vseh varnostnih zahtev.',
      );
    }

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: payload.password,
      options: {
        data: {
          full_name: trimmedName,
        },
      },
    });

    if (error) {
      throw new Error(translateAuthError(error.message));
    }

    const userSession = data.session?.user ? mapUserToSession(data.session.user) : null;
    return {
      session: userSession,
      requiresEmailConfirmation: !data.session,
    };
  }

  async logout(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(translateAuthError(error.message));
    }
  }

  async requestPasswordReset(email: string): Promise<string> {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      throw new Error('Vnesite veljaven e-poštni naslov.');
    }

    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: `${window.location.origin}/ponastavitev-gesla`,
    });

    if (error) {
      throw new Error(translateAuthError(error.message));
    }

    return 'Če račun s tem e-poštnim naslovom obstaja, boste prejeli povezavo za ponastavitev gesla.';
  }

  async updatePassword(newPassword: string): Promise<void> {
    const passwordEval = evaluatePassword(newPassword ?? '');
    if (!passwordEval.isValid) {
      throw new Error(
        passwordEval.firstError ?? 'Geslo ne izpolnjuje vseh varnostnih zahtev.',
      );
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      throw new Error(translateAuthError(error.message));
    }
  }
}

export const authService: AuthService = new SupabaseAuthService();
