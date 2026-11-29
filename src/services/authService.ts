import type { User } from '@supabase/supabase-js';
import type {
  LoginCredentials,
  RegisterPayload,
  RegisterResult,
  UserSession,
} from '../types/gradko';
import { supabase } from '../utils/supabase';

export interface AuthService {
  getSession(): Promise<UserSession | null>;
  onAuthStateChange(callback: (session: UserSession | null) => void): () => void;
  login(credentials: LoginCredentials): Promise<UserSession>;
  register(payload: RegisterPayload): Promise<RegisterResult>;
  logout(): Promise<void>;
  requestPasswordReset(email: string): Promise<string>;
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
  if (lower.includes('password should be at least')) {
    return 'Geslo je prekratko. Uporabite vsaj 8 znakov.';
  }
  if (lower.includes('rate limit')) {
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

  onAuthStateChange(callback: (session: UserSession | null) => void): () => void {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(session?.user ? mapUserToSession(session.user) : null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }

  async login(credentials: LoginCredentials): Promise<UserSession> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: credentials.email.trim().toLowerCase(),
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
    const { data, error } = await supabase.auth.signUp({
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      options: {
        data: {
          full_name: payload.fullName.trim(),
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
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: `${window.location.origin}/prijava`,
    });

    if (error) {
      throw new Error(translateAuthError(error.message));
    }

    return `Povezava za ponastavitev gesla je bila poslana na ${normalizedEmail}.`;
  }
}

export const authService: AuthService = new SupabaseAuthService();
