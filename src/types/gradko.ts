export type ProjectStatus = 'Načrtovano' | 'V izvajanju' | 'Zaključeno';

export type MaterialUnit = 'm³' | 't' | 'kg' | 'm²' | 'm' | 'kos';

export interface UserSession {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
}

export interface RegisterResult {
  session: UserSession | null;
  requiresEmailConfirmation: boolean;
}

export interface Project {
  id: string;
  name: string;
  location: string;
  client: string;
  supervisorName?: string;
  startDate: string; // YYYY-MM-DD
  expectedEndDate: string; // YYYY-MM-DD
  description: string;
  status: ProjectStatus;
  /** Osnovne zgodovinske delovne ure pred novimi vnosi */
  historicalHours: number;
  createdAt: string;
  updatedAt: string;
}

export type ProjectInput = Omit<Project, 'id' | 'historicalHours' | 'createdAt' | 'updatedAt'>;

export interface MaterialItem {
  id: string;
  name: string;
  quantity: number;
  unit: MaterialUnit;
}

export interface SitePhoto {
  id: string;
  url: string;
  storagePath?: string;
  filename: string;
  caption: string;
  dateLabel: string;
}

export interface DailyEntry {
  id: string;
  reportNumber: string;
  projectId: string;
  date: string; // YYYY-MM-DD
  weather: string;
  workers: number;
  hours: number;
  description: string;
  materials: MaterialItem[];
  photos: SitePhoto[];
  notes: string;
  siteManagerName: string;
  supervisorName: string;
  createdAt: string;
  updatedAt: string;
}

export type DailyEntryInput = Omit<
  DailyEntry,
  'id' | 'reportNumber' | 'createdAt' | 'updatedAt'
>;

export interface GradkoStoreState {
  projects: Project[];
  entries: DailyEntry[];
}
