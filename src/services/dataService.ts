import type {
  DailyEntry,
  DailyEntryInput,
  GradkoStoreState,
  MaterialItem,
  MaterialUnit,
  Project,
  ProjectInput,
  ProjectStatus,
  SitePhoto,
} from '../types/gradko';
import { supabase } from '../utils/supabase';
import {
  HOURS_MAX,
  HOURS_MIN,
  MATERIAL_QTY_MAX,
  MATERIAL_QTY_MIN,
  WORKERS_MAX,
  WORKERS_MIN,
  hasAtMostTwoDecimals,
} from '../utils/numberValidation';

const STORAGE_BUCKET = 'site-photos';
const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface GradkoRepository {
  loadState(): Promise<GradkoStoreState>;
  createProject(input: ProjectInput): Promise<Project>;
  updateProject(id: string, input: ProjectInput): Promise<Project>;
  deleteProject(id: string): Promise<void>;
  createEntry(input: DailyEntryInput): Promise<DailyEntry>;
  updateEntry(id: string, input: DailyEntryInput): Promise<DailyEntry>;
  deleteEntry(id: string): Promise<void>;
  resetDemoData(): Promise<GradkoStoreState>;
}

interface ProjectRow {
  id: string;
  user_id: string;
  name: string;
  location: string;
  client: string;
  supervisor_name: string | null;
  start_date: string;
  expected_end_date: string;
  description: string;
  status: ProjectStatus;
  historical_hours: number;
  created_at: string;
  updated_at: string;
}

interface MaterialRow {
  id: string;
  entry_id: string;
  name: string;
  quantity: number | string;
  unit: MaterialUnit;
}

interface PhotoRow {
  id: string;
  entry_id: string;
  storage_path: string;
  filename: string;
  caption: string;
  date_label: string;
}

interface EntryRow {
  id: string;
  project_id: string;
  user_id: string;
  report_number: string;
  date: string;
  weather: string;
  workers: number;
  hours: number | string;
  description: string;
  notes: string;
  site_manager_name: string;
  supervisor_name: string;
  created_at: string;
  updated_at: string;
  materials?: MaterialRow[];
  photos?: PhotoRow[];
}

function mapProjectRow(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    location: row.location,
    client: row.client,
    supervisorName: row.supervisor_name ?? '',
    startDate: row.start_date,
    expectedEndDate: row.expected_end_date,
    description: row.description,
    status: row.status,
    historicalHours: Number(row.historical_hours ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapEntryRow(row: EntryRow, signedUrlMap: Map<string, string>): DailyEntry {
  const materials: MaterialItem[] = (row.materials ?? []).map((m) => ({
    id: m.id,
    name: m.name,
    quantity: Number(m.quantity),
    unit: m.unit,
  }));

  const photos: SitePhoto[] = (row.photos ?? []).map((p) => {
    const isDirectUrl =
      p.storage_path.startsWith('/') || p.storage_path.startsWith('http');
    const url = isDirectUrl
      ? p.storage_path
      : (signedUrlMap.get(p.storage_path) ?? '');
    return {
      id: p.id,
      url,
      storagePath: p.storage_path,
      filename: p.filename,
      caption: p.caption,
      dateLabel: p.date_label,
    };
  });

  return {
    id: row.id,
    reportNumber: row.report_number,
    projectId: row.project_id,
    date: row.date,
    weather: row.weather,
    workers: Number(row.workers),
    hours: Number(row.hours),
    description: row.description,
    materials,
    photos,
    notes: row.notes,
    siteManagerName: row.site_manager_name,
    supervisorName: row.supervisor_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64Data] = dataUrl.split(',');
  const mimeMatch = /data:([^;]+);/.exec(header ?? '');
  const mimeType = mimeMatch?.[1] ?? 'image/jpeg';
  const binary = window.atob(base64Data ?? '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function sanitizeFilename(filename: string): string {
  return filename
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_');
}

function isStoragePath(path: string | undefined): path is string {
  return Boolean(path && !path.startsWith('/') && !path.startsWith('http'));
}

async function createSignedUrlMap(storagePaths: string[]): Promise<Map<string, string>> {
  const uniquePaths = Array.from(new Set(storagePaths.filter(isStoragePath)));
  const map = new Map<string, string>();
  if (uniquePaths.length === 0) return map;

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrls(uniquePaths, 3600);

  if (error || !data) {
    return map;
  }

  for (const item of data) {
    if (item.path && item.signedUrl) {
      map.set(item.path, item.signedUrl);
    }
  }
  return map;
}

async function requireAuthenticatedUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error('Za to dejanje morate biti prijavljeni.');
  }
  return data.user.id;
}

function validateEntryNumericBounds(input: DailyEntryInput): void {
  if (
    !Number.isSafeInteger(input.workers) ||
    input.workers < WORKERS_MIN ||
    input.workers > WORKERS_MAX
  ) {
    throw new Error('Število delavcev mora biti celo število med 0 in 9.999.');
  }

  if (
    !Number.isFinite(input.hours) ||
    input.hours < HOURS_MIN ||
    input.hours > HOURS_MAX ||
    !hasAtMostTwoDecimals(input.hours)
  ) {
    throw new Error(
      'Skupno število delovnih ur mora biti med 0 in 99.999,99 z največ dvema decimalnima mestoma.',
    );
  }

  for (const mat of input.materials) {
    if (
      !Number.isFinite(mat.quantity) ||
      mat.quantity < MATERIAL_QTY_MIN ||
      mat.quantity > MATERIAL_QTY_MAX ||
      !hasAtMostTwoDecimals(mat.quantity)
    ) {
      throw new Error(
        `Količina materiala (${mat.name}) mora biti med 0,01 in 999.999,99 z največ dvema decimalnima mestoma.`,
      );
    }
  }
}

async function uploadEntryPhotos(
  userId: string,
  projectId: string,
  entryId: string,
  photos: SitePhoto[],
): Promise<void> {
  if (photos.length === 0) return;

  const rowsToInsert: Array<{
    entry_id: string;
    user_id: string;
    storage_path: string;
    filename: string;
    caption: string;
    date_label: string;
  }> = [];

  for (const photo of photos) {
    let storagePath = photo.storagePath;

    if (!storagePath && photo.url.startsWith('data:')) {
      const safeName = sanitizeFilename(photo.filename || 'fotografija.jpg');
      const objectPath = `${userId}/${projectId}/${entryId}/${crypto.randomUUID()}-${safeName}`;
      const blob = dataUrlToBlob(photo.url);

      if (!ALLOWED_PHOTO_MIME_TYPES.has(blob.type)) {
        throw new Error(
          `Nepodprt format slike (${photo.filename}). Dovoljeni so samo JPEG, PNG in WebP.`,
        );
      }
      if (blob.size > MAX_PHOTO_SIZE_BYTES) {
        throw new Error(
          `Fotografija (${photo.filename}) presega največjo dovoljeno velikost 5 MB.`,
        );
      }

      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(objectPath, blob, {
          contentType: blob.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`Nalaganje fotografije (${photo.filename}) ni uspelo: ${uploadError.message}`);
      }
      storagePath = objectPath;
    }

    if (!storagePath || !storagePath.startsWith(`${userId}/`)) {
      throw new Error(`Neveljavna pot fotografije (${photo.filename}).`);
    }

    rowsToInsert.push({
      entry_id: entryId,
      user_id: userId,
      storage_path: storagePath,
      filename: photo.filename,
      caption: photo.caption,
      date_label: photo.dateLabel,
    });
  }

  if (rowsToInsert.length > 0) {
    const { error } = await supabase.from('photos').insert(rowsToInsert);
    if (error) {
      throw new Error(`Shranjevanje podatkov o fotografijah ni uspelo: ${error.message}`);
    }
  }
}

async function fetchEntryWithRelations(entryId: string): Promise<DailyEntry> {
  const { data, error } = await supabase
    .from('daily_entries')
    .select('*, materials(*), photos(*)')
    .eq('id', entryId)
    .single();

  if (error || !data) {
    throw new Error('Branje shranjenega dnevnega vnosa ni uspelo.');
  }

  const row = data as EntryRow;
  const photoPaths = (row.photos ?? []).map((p) => p.storage_path);
  const signedMap = await createSignedUrlMap(photoPaths);
  return mapEntryRow(row, signedMap);
}

class SupabaseGradkoRepository implements GradkoRepository {
  async loadState(): Promise<GradkoStoreState> {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      return { projects: [], entries: [] };
    }

    const [projectsRes, entriesRes] = await Promise.all([
      supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('daily_entries')
        .select('*, materials(*), photos(*)')
        .order('date', { ascending: false })
        .order('created_at', { ascending: false }),
    ]);

    if (projectsRes.error) {
      throw new Error(`Nalaganje projektov ni uspelo: ${projectsRes.error.message}`);
    }
    if (entriesRes.error) {
      throw new Error(`Nalaganje dnevnih vnosov ni uspelo: ${entriesRes.error.message}`);
    }

    const entryRows = (entriesRes.data ?? []) as EntryRow[];
    const allPhotoPaths = entryRows.flatMap((e) =>
      (e.photos ?? []).map((p) => p.storage_path),
    );
    const signedUrlMap = await createSignedUrlMap(allPhotoPaths);

    return {
      projects: ((projectsRes.data ?? []) as ProjectRow[]).map(mapProjectRow),
      entries: entryRows.map((row) => mapEntryRow(row, signedUrlMap)),
    };
  }

  async createProject(input: ProjectInput): Promise<Project> {
    const userId = await requireAuthenticatedUserId();
    const { data, error } = await supabase
      .from('projects')
      .insert({
        user_id: userId,
        name: input.name,
        location: input.location,
        client: input.client,
        supervisor_name: input.supervisorName,
        start_date: input.startDate,
        expected_end_date: input.expectedEndDate,
        description: input.description,
        status: input.status,
        historical_hours: 0,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(`Ustvarjanje projekta ni uspelo: ${error?.message ?? 'Neznana napaka'}`);
    }
    return mapProjectRow(data as ProjectRow);
  }

  async updateProject(id: string, input: ProjectInput): Promise<Project> {
    await requireAuthenticatedUserId();
    const { data, error } = await supabase
      .from('projects')
      .update({
        name: input.name,
        location: input.location,
        client: input.client,
        supervisor_name: input.supervisorName,
        start_date: input.startDate,
        expected_end_date: input.expectedEndDate,
        description: input.description,
        status: input.status,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(`Posodabljanje projekta ni uspelo: ${error?.message ?? 'Projekt ni najden.'}`);
    }
    return mapProjectRow(data as ProjectRow);
  }

  async deleteProject(id: string): Promise<void> {
    await requireAuthenticatedUserId();

    const { data: projectEntries } = await supabase
      .from('daily_entries')
      .select('id, photos(storage_path)')
      .eq('project_id', id);

    const storagePaths = (projectEntries ?? [])
      .flatMap((e) => (e.photos as Array<{ storage_path: string }> | null) ?? [])
      .map((p) => p.storage_path)
      .filter(isStoragePath);

    if (storagePaths.length > 0) {
      await supabase.storage.from(STORAGE_BUCKET).remove(storagePaths);
    }

    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) {
      throw new Error(`Brisanje projekta ni uspelo: ${error.message}`);
    }
  }

  async createEntry(input: DailyEntryInput): Promise<DailyEntry> {
    validateEntryNumericBounds(input);
    const userId = await requireAuthenticatedUserId();

    const { data: entryData, error: entryError } = await supabase
      .from('daily_entries')
      .insert({
        project_id: input.projectId,
        user_id: userId,
        date: input.date,
        weather: input.weather,
        workers: input.workers,
        hours: input.hours,
        description: input.description,
        notes: input.notes,
        site_manager_name: input.siteManagerName,
        supervisor_name: input.supervisorName,
      })
      .select('id')
      .single();

    if (entryError || !entryData) {
      throw new Error(`Shranjevanje dnevnega vnosa ni uspelo: ${entryError?.message ?? ''}`);
    }

    const entryId = entryData.id as string;

    if (input.materials.length > 0) {
      const { error: matError } = await supabase.from('materials').insert(
        input.materials.map((m) => ({
          entry_id: entryId,
          user_id: userId,
          name: m.name,
          quantity: m.quantity,
          unit: m.unit,
        })),
      );
      if (matError) {
        throw new Error(`Shranjevanje materialov ni uspelo: ${matError.message}`);
      }
    }

    await uploadEntryPhotos(userId, input.projectId, entryId, input.photos);
    return fetchEntryWithRelations(entryId);
  }

  async updateEntry(id: string, input: DailyEntryInput): Promise<DailyEntry> {
    validateEntryNumericBounds(input);
    const userId = await requireAuthenticatedUserId();

    const { error: updateError } = await supabase
      .from('daily_entries')
      .update({
        project_id: input.projectId,
        date: input.date,
        weather: input.weather,
        workers: input.workers,
        hours: input.hours,
        description: input.description,
        notes: input.notes,
        site_manager_name: input.siteManagerName,
        supervisor_name: input.supervisorName,
      })
      .eq('id', id);

    if (updateError) {
      throw new Error(`Posodabljanje dnevnega vnosa ni uspelo: ${updateError.message}`);
    }

    // Zamenjava materialov
    await supabase.from('materials').delete().eq('entry_id', id);
    if (input.materials.length > 0) {
      const { error: matError } = await supabase.from('materials').insert(
        input.materials.map((m) => ({
          entry_id: id,
          user_id: userId,
          name: m.name,
          quantity: m.quantity,
          unit: m.unit,
        })),
      );
      if (matError) {
        throw new Error(`Posodabljanje materialov ni uspelo: ${matError.message}`);
      }
    }

    // Sinhronizacija fotografij
    const { data: existingPhotos } = await supabase
      .from('photos')
      .select('id, storage_path')
      .eq('entry_id', id);

    const keptIds = new Set(input.photos.map((p) => p.id));
    const removedPhotos = (existingPhotos ?? []).filter((p) => !keptIds.has(p.id));

    if (removedPhotos.length > 0) {
      const removedPaths = removedPhotos
        .map((p) => p.storage_path as string)
        .filter(isStoragePath);
      if (removedPaths.length > 0) {
        await supabase.storage.from(STORAGE_BUCKET).remove(removedPaths);
      }
      await supabase
        .from('photos')
        .delete()
        .in(
          'id',
          removedPhotos.map((p) => p.id),
        );
    }

    const newPhotos = input.photos.filter(
      (p) => !existingPhotos?.some((ep) => ep.id === p.id),
    );
    await uploadEntryPhotos(userId, input.projectId, id, newPhotos);

    return fetchEntryWithRelations(id);
  }

  async deleteEntry(id: string): Promise<void> {
    await requireAuthenticatedUserId();

    const { data: entryPhotos } = await supabase
      .from('photos')
      .select('storage_path')
      .eq('entry_id', id);

    const storagePaths = (entryPhotos ?? [])
      .map((p) => p.storage_path as string)
      .filter(isStoragePath);

    if (storagePaths.length > 0) {
      await supabase.storage.from(STORAGE_BUCKET).remove(storagePaths);
    }

    const { error } = await supabase.from('daily_entries').delete().eq('id', id);
    if (error) {
      throw new Error(`Brisanje dnevnega vnosa ni uspelo: ${error.message}`);
    }
  }

  async resetDemoData(): Promise<GradkoStoreState> {
    return this.loadState();
  }
}

export const gradkoRepository: GradkoRepository = new SupabaseGradkoRepository();
