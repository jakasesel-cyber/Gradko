import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { authService } from '../services/authService';
import { gradkoRepository } from '../services/dataService';
import type {
  DailyEntry,
  DailyEntryInput,
  LoginCredentials,
  Project,
  ProjectInput,
  RegisterPayload,
  RegisterResult,
  UserSession,
} from '../types/gradko';

interface GradkoContextValue {
  session: UserSession | null;
  isPasswordRecovery: boolean;
  isLoadingAuth: boolean;
  isLoadingData: boolean;
  dataError: string | null;
  projects: Project[];
  entries: DailyEntry[];
  login: (credentials: LoginCredentials) => Promise<UserSession>;
  register: (payload: RegisterPayload) => Promise<RegisterResult>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<string>;
  updatePassword: (newPassword: string) => Promise<void>;
  createProject: (input: ProjectInput) => Promise<Project>;
  updateProject: (id: string, input: ProjectInput) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  createEntry: (input: DailyEntryInput) => Promise<DailyEntry>;
  updateEntry: (id: string, input: DailyEntryInput) => Promise<DailyEntry>;
  deleteEntry: (id: string) => Promise<void>;
  getProjectTotalHours: (projectId: string) => number;
  resetDemoData: () => Promise<void>;
}

const GradkoContext = createContext<GradkoContextValue | null>(null);

export function GradkoProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<UserSession | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [entries, setEntries] = useState<DailyEntry[]>([]);

  useEffect(() => {
    let active = true;

    authService
      .getSession()
      .then((initialSession) => {
        if (active) {
          setSession(initialSession);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingAuth(false);
        }
      });

    const unsubscribe = authService.onAuthStateChange((nextSession, event) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      } else if (event === 'SIGNED_OUT') {
        setIsPasswordRecovery(false);
      }
      setSession(nextSession);
      setIsLoadingAuth(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (isLoadingAuth) return;

    if (!session) {
      setProjects([]);
      setEntries([]);
      setDataError(null);
      setIsLoadingData(false);
      return;
    }

    let active = true;
    setIsLoadingData(true);
    setDataError(null);

    gradkoRepository
      .loadState()
      .then((state) => {
        if (active) {
          setProjects(state.projects);
          setEntries(state.entries);
        }
      })
      .catch((err) => {
        if (active) {
          setDataError(
            err instanceof Error ? err.message : 'Nalaganje podatkov iz baze ni uspelo.',
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingData(false);
        }
      });

    return () => {
      active = false;
    };
  }, [session?.id, isLoadingAuth]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const nextSession = await authService.login(credentials);
    setSession(nextSession);
    return nextSession;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const result = await authService.register(payload);
    if (result.session) {
      setSession(result.session);
    }
    return result;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setIsPasswordRecovery(false);
    setSession(null);
    setProjects([]);
    setEntries([]);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    return authService.requestPasswordReset(email);
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    await authService.updatePassword(newPassword);
  }, []);

  const createProject = useCallback(async (input: ProjectInput) => {
    const created = await gradkoRepository.createProject(input);
    setProjects((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateProject = useCallback(async (id: string, input: ProjectInput) => {
    const updated = await gradkoRepository.updateProject(id, input);
    setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
    return updated;
  }, []);

  const deleteProject = useCallback(async (id: string) => {
    await gradkoRepository.deleteProject(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setEntries((prev) => prev.filter((e) => e.projectId !== id));
  }, []);

  const createEntry = useCallback(async (input: DailyEntryInput) => {
    const created = await gradkoRepository.createEntry(input);
    setEntries((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateEntry = useCallback(async (id: string, input: DailyEntryInput) => {
    const updated = await gradkoRepository.updateEntry(id, input);
    setEntries((prev) => prev.map((e) => (e.id === id ? updated : e)));
    return updated;
  }, []);

  const deleteEntry = useCallback(async (id: string) => {
    await gradkoRepository.deleteEntry(id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const getProjectTotalHours = useCallback(
    (projectId: string) => {
      const project = projects.find((p) => p.id === projectId);
      const base = project?.historicalHours ?? 0;
      const entryHours = entries
        .filter((e) => e.projectId === projectId)
        .reduce((sum, e) => sum + e.hours, 0);
      return base + entryHours;
    },
    [projects, entries],
  );

  const resetDemoData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const state = await gradkoRepository.resetDemoData();
      setProjects(state.projects);
      setEntries(state.entries);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  const value = useMemo<GradkoContextValue>(
    () => ({
      session,
      isPasswordRecovery,
      isLoadingAuth,
      isLoadingData,
      dataError,
      projects,
      entries,
      login,
      register,
      logout,
      requestPasswordReset,
      updatePassword,
      createProject,
      updateProject,
      deleteProject,
      createEntry,
      updateEntry,
      deleteEntry,
      getProjectTotalHours,
      resetDemoData,
    }),
    [
      session,
      isPasswordRecovery,
      isLoadingAuth,
      isLoadingData,
      dataError,
      projects,
      entries,
      login,
      register,
      logout,
      requestPasswordReset,
      updatePassword,
      createProject,
      updateProject,
      deleteProject,
      createEntry,
      updateEntry,
      deleteEntry,
      getProjectTotalHours,
      resetDemoData,
    ],
  );

  return <GradkoContext.Provider value={value}>{children}</GradkoContext.Provider>;
}

export function useGradko(): GradkoContextValue {
  const ctx = useContext(GradkoContext);
  if (!ctx) {
    throw new Error('useGradko mora biti uporabljen znotraj GradkoProvider.');
  }
  return ctx;
}
