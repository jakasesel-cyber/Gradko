import { createClient } from 'jsr:@supabase/supabase-js@2';

type SummaryPeriod = '7d' | '30d' | 'all';

interface RequestPayload {
  projectId?: string;
  period?: SummaryPeriod;
}

interface MaterialRow {
  name: string;
  quantity: number | string;
  unit: string;
}

interface EntryRow {
  date: string;
  weather: string;
  workers: number;
  hours: number | string;
  description: string;
  notes: string;
  materials?: MaterialRow[];
}

interface AggregatedMaterial {
  name: string;
  unit: string;
  totalQuantity: number;
}

interface GeminiAttemptResult {
  ok: boolean;
  summaryText?: string;
  httpStatus: number;
  apiStatus?: string;
  sanitizedError?: string;
  retriesUsed: number;
  isPermanentAuthOrClientError: boolean;
  isModelNotFound: boolean;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const userRequestTimestamps = new Map<string, number[]>();

const DEFAULT_PRIMARY_MODEL = 'gemini-flash-latest';
const DEFAULT_FALLBACK_MODEL = 'gemini-2.5-flash-lite';
const TRANSIENT_HTTP_STATUSES = new Set([429, 500, 502, 503, 504]);
const MAX_RETRIES_PER_MODEL = 3;
const BACKOFF_BASE_DELAYS_MS = [1000, 2000, 4000] as const;
const MAX_JITTER_MS = 350;
const PER_REQUEST_TIMEOUT_MS = 15_000;
const TOTAL_GEMINI_BUDGET_MS = 45_000;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

function checkRateLimit(userId: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const timestamps = (userRequestTimestamps.get(userId) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS,
  );

  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000));
    userRequestTimestamps.set(userId, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  userRequestTimestamps.set(userId, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

function getCutoffDateIso(period: SummaryPeriod): string | null {
  if (period === 'all') return null;
  const days = period === '7d' ? 7 : 30;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - (days - 1));
  return cutoff.toISOString().slice(0, 10);
}

function formatPeriodLabel(period: SummaryPeriod): string {
  if (period === '7d') return 'Zadnjih 7 dni';
  if (period === '30d') return 'Zadnjih 30 dni';
  return 'Celoten projekt';
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function sanitizeErrorText(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z_-]+/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .slice(0, 300);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callSingleGeminiModel(options: {
  model: string;
  isFallback: boolean;
  apiKey: string;
  requestBody: string;
  deadlineMs: number;
}): Promise<GeminiAttemptResult> {
  const { model, isFallback, apiKey, requestBody, deadlineMs } = options;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  let retriesUsed = 0;
  let lastHttpStatus = 502;
  let lastApiStatus: string | undefined;
  let lastSanitizedError = '';

  for (let attempt = 0; attempt <= MAX_RETRIES_PER_MODEL; attempt += 1) {
    if (attempt > 0) {
      const baseDelay = BACKOFF_BASE_DELAYS_MS[attempt - 1] ?? 4000;
      const jitter = Math.floor(Math.random() * MAX_JITTER_MS);
      const waitMs = baseDelay + jitter;
      const remainingMs = deadlineMs - Date.now();
      if (remainingMs <= waitMs + 2000) {
        console.warn(
          JSON.stringify({
            event: 'gemini_retry_budget_exhausted',
            model,
            isFallback,
            retriesUsed,
            lastHttpStatus,
          }),
        );
        break;
      }
      retriesUsed += 1;
      await sleep(waitMs);
    }

    const remainingForFetch = Math.max(2000, Math.min(PER_REQUEST_TIMEOUT_MS, deadlineMs - Date.now()));
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: requestBody,
        signal: AbortSignal.timeout(remainingForFetch),
      });
    } catch (networkErr) {
      lastHttpStatus = 504;
      lastApiStatus = networkErr instanceof Error ? networkErr.name : 'NetworkError';
      lastSanitizedError = sanitizeErrorText(
        networkErr instanceof Error ? networkErr.message : 'Network error',
      );
      console.warn(
        JSON.stringify({
          event: 'gemini_request_exception',
          model,
          isFallback,
          attempt: attempt + 1,
          retriesUsed,
          httpStatus: lastHttpStatus,
          apiStatus: lastApiStatus,
          message: lastSanitizedError,
        }),
      );
      continue;
    }

    lastHttpStatus = response.status;

    if (response.ok) {
      const geminiJson = (await response.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{ text?: string }>;
          };
        }>;
      };

      const summaryText =
        geminiJson.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? '')
          .join('')
          .trim() ?? '';

      if (summaryText) {
        console.info(
          JSON.stringify({
            event: 'gemini_request_success',
            model,
            isFallback,
            retriesUsed,
            httpStatus: response.status,
          }),
        );
        return {
          ok: true,
          summaryText,
          httpStatus: response.status,
          retriesUsed,
          isPermanentAuthOrClientError: false,
          isModelNotFound: false,
        };
      }

      lastHttpStatus = 502;
      lastApiStatus = 'EMPTY_RESPONSE';
      lastSanitizedError = 'Gemini API returned an empty summary text.';
      console.warn(
        JSON.stringify({
          event: 'gemini_empty_response',
          model,
          isFallback,
          attempt: attempt + 1,
          retriesUsed,
          httpStatus: lastHttpStatus,
        }),
      );
      continue;
    }

    let rawMessage = '';
    let apiStatus = '';
    try {
      const errBody = (await response.json()) as {
        error?: { message?: string; status?: string };
      };
      rawMessage = String(errBody?.error?.message ?? '');
      apiStatus = String(errBody?.error?.status ?? '');
    } catch {
      rawMessage = '';
    }

    lastApiStatus = apiStatus || undefined;
    lastSanitizedError = sanitizeErrorText(rawMessage || 'No error message returned');

    console.error(
      JSON.stringify({
        event: 'gemini_api_error',
        model,
        isFallback,
        attempt: attempt + 1,
        retriesUsed,
        httpStatus: response.status,
        apiStatus: lastApiStatus,
        message: lastSanitizedError,
      }),
    );

    if (response.status === 400 || response.status === 401 || response.status === 403) {
      return {
        ok: false,
        httpStatus: response.status,
        apiStatus: lastApiStatus,
        sanitizedError: lastSanitizedError,
        retriesUsed,
        isPermanentAuthOrClientError: true,
        isModelNotFound: false,
      };
    }

    if (response.status === 404) {
      return {
        ok: false,
        httpStatus: response.status,
        apiStatus: lastApiStatus,
        sanitizedError: lastSanitizedError,
        retriesUsed,
        isPermanentAuthOrClientError: false,
        isModelNotFound: true,
      };
    }

    if (!TRANSIENT_HTTP_STATUSES.has(response.status)) {
      return {
        ok: false,
        httpStatus: response.status,
        apiStatus: lastApiStatus,
        sanitizedError: lastSanitizedError,
        retriesUsed,
        isPermanentAuthOrClientError: true,
        isModelNotFound: false,
      };
    }
  }

  return {
    ok: false,
    httpStatus: lastHttpStatus,
    apiStatus: lastApiStatus,
    sanitizedError: lastSanitizedError,
    retriesUsed,
    isPermanentAuthOrClientError: false,
    isModelNotFound: false,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Dovoljena je samo metoda POST.' }, 405);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Manjka avtentikacijski žeton. Prijavite se znova.' }, 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
  const primaryModel =
    Deno.env.get('GEMINI_PRIMARY_MODEL')?.trim() || DEFAULT_PRIMARY_MODEL;
  const fallbackModel =
    Deno.env.get('GEMINI_FALLBACK_MODEL')?.trim() || DEFAULT_FALLBACK_MODEL;

  if (!supabaseUrl || !supabaseAnonKey) {
    return jsonResponse({ error: 'Manjka konfiguracija Supabase na strežniku.' }, 500);
  }

  if (!geminiApiKey) {
    return jsonResponse(
      { error: 'Strežniška skrivnost GEMINI_API_KEY ni nastavljena.' },
      500,
    );
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: { Authorization: authHeader },
    },
  });

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return jsonResponse(
      { error: 'Seja ni veljavna ali je potekla. Prijavite se znova.' },
      401,
    );
  }

  const rate = checkRateLimit(user.id);
  if (!rate.allowed) {
    return jsonResponse(
      {
        error: `Preveč zahtev za AI-povzetek. Počakajte ${rate.retryAfterSec} sekund in poskusite znova.`,
      },
      429,
    );
  }

  let payload: RequestPayload;
  try {
    payload = (await req.json()) as RequestPayload;
  } catch {
    return jsonResponse({ error: 'Neveljavna oblika zahteve (JSON).' }, 400);
  }

  const projectId = typeof payload.projectId === 'string' ? payload.projectId.trim() : '';
  const period: SummaryPeriod =
    payload.period === '7d' || payload.period === '30d' || payload.period === 'all'
      ? payload.period
      : '30d';

  if (!projectId) {
    return jsonResponse({ error: 'Manjka identifikator projekta.' }, 400);
  }

  // Preverjanje lastništva projekta na strežniški strani (brez osebnih podatkov)
  const { data: project, error: projectError } = await supabase
    .from('projects')
    .select('id, name, location, status, start_date, expected_end_date, description')
    .eq('id', projectId)
    .eq('user_id', user.id)
    .single();

  if (projectError || !project) {
    return jsonResponse(
      { error: 'Projekt ne obstaja ali nimate dovoljenja za dostop do njega.' },
      404,
    );
  }

  // Pridobivanje dnevnih vnosov in materialov (brez imen oseb in brez fotografij)
  let entriesQuery = supabase
    .from('daily_entries')
    .select('date, weather, workers, hours, description, notes, materials(name, quantity, unit)')
    .eq('project_id', projectId)
    .eq('user_id', user.id)
    .order('date', { ascending: true });

  const cutoffIso = getCutoffDateIso(period);
  if (cutoffIso) {
    entriesQuery = entriesQuery.gte('date', cutoffIso);
  }

  const { data: entriesData, error: entriesError } = await entriesQuery;
  if (entriesError) {
    return jsonResponse(
      { error: 'Pridobivanje dnevnih vnosov iz podatkovne baze ni uspelo.' },
      500,
    );
  }

  const entries = (entriesData ?? []) as EntryRow[];
  if (entries.length === 0) {
    return jsonResponse({
      empty: true,
      message:
        period === 'all'
          ? 'Projekt še nima evidentiranih dnevnih vnosov, zato AI-povzetka ni mogoče ustvariti.'
          : `V izbranem obdobju (${formatPeriodLabel(period).toLowerCase()}) ni evidentiranih dnevnih vnosov.`,
    });
  }

  // Programski izračun količin in delovnih ur pred pošiljanjem modelu
  const entryCount = entries.length;
  const totalHours = roundTwo(
    entries.reduce((sum, entry) => sum + Number(entry.hours || 0), 0),
  );
  const totalWorkerDays = entries.reduce(
    (sum, entry) => sum + Number(entry.workers || 0),
    0,
  );
  const avgWorkers = roundTwo(totalWorkerDays / entryCount);

  const materialTotalsMap = new Map<string, AggregatedMaterial>();
  for (const entry of entries) {
    for (const mat of entry.materials ?? []) {
      const cleanName = String(mat.name ?? '').trim();
      const cleanUnit = String(mat.unit ?? '').trim();
      const qty = Number(mat.quantity || 0);
      if (!cleanName || qty <= 0) continue;

      const key = `${cleanName.toLowerCase()}__${cleanUnit}`;
      const existing = materialTotalsMap.get(key);
      if (existing) {
        existing.totalQuantity = roundTwo(existing.totalQuantity + qty);
      } else {
        materialTotalsMap.set(key, {
          name: cleanName,
          unit: cleanUnit,
          totalQuantity: roundTwo(qty),
        });
      }
    }
  }

  const aggregatedMaterials = Array.from(materialTotalsMap.values());

  const structuredContext = {
    projekt: {
      naziv: project.name,
      lokacija: project.location,
      status: project.status,
      datum_zacetka: project.start_date,
      predviden_zakljucek: project.expected_end_date,
      opis: project.description,
    },
    obdobje: formatPeriodLabel(period),
    programsko_izracunana_statistika: {
      stevilo_dnevnih_vnosov: entryCount,
      skupno_stevilo_delovnih_ur: totalHours,
      povprecno_stevilo_delavcev_na_vnos: avgWorkers,
      skupna_poraba_materiala: aggregatedMaterials,
    },
    dnevni_vnosi: entries.map((e) => ({
      datum: e.date,
      vreme: e.weather,
      delavci: Number(e.workers || 0),
      ure: Number(e.hours || 0),
      opis_del: e.description,
      opombe: e.notes,
    })),
  };

  const systemInstruction = `Si strokovni gradbeni asistent za aplikacijo Gradko (digitalni gradbeni dnevnik).
Pripravi strokoven, jasen in pregleden povzetek napredka gradbenega projekta v slovenskem jeziku.

STROGA PRAVILA:
1. Uporabljaj IZKLJUČNO podatke iz priloženega JSON zapisa. Ne izmišljuj si nobenih del, materialov, količin, ur, datumov ali težav.
2. Za skupno število delovnih ur in količine materialov uporabi natančne vrednosti iz polja "programsko_izracunana_statistika" — ne računaj jih na novo in ne zaokrožuj po svoje.
3. Če v dnevnikih ni zabeleženih težav ali pripomb, to jasno navedi ("V obravnavanem obdobju ni bilo zabeleženih posebnih težav.").
4. Če ni porabljenega materiala, to jasno navedi.
5. Uporabi točno naslednje razdelke (z markdown naslovi ##):
## Pregled opravljenih del
## Skupno število delovnih ur
## Pregled porabljenega materiala
## Povzetek napredka projekta
## Zabeležene težave in opombe`;

  const requestBody = JSON.stringify({
    system_instruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `Pripravi AI-povzetek napredka projekta na podlagi naslednjih podatkov:\n\n${JSON.stringify(structuredContext, null, 2)}`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 2048,
    },
  });

  const deadlineMs = Date.now() + TOTAL_GEMINI_BUDGET_MS;

  const primaryResult = await callSingleGeminiModel({
    model: primaryModel,
    isFallback: false,
    apiKey: geminiApiKey,
    requestBody,
    deadlineMs,
  });

  if (primaryResult.ok && primaryResult.summaryText) {
    return jsonResponse({
      empty: false,
      summary: primaryResult.summaryText,
      stats: {
        period,
        periodLabel: formatPeriodLabel(period),
        entryCount,
        totalHours,
        avgWorkers,
        materials: aggregatedMaterials,
      },
      generatedAt: new Date().toISOString(),
    });
  }

  if (primaryResult.isPermanentAuthOrClientError) {
    if (primaryResult.httpStatus === 401 || primaryResult.httpStatus === 403) {
      return jsonResponse(
        {
          error:
            'API-ključ GEMINI_API_KEY ni veljaven ali nima ustreznih dovoljenj za storitev Gemini.',
        },
        502,
      );
    }
    return jsonResponse(
      {
        error: `Zahteva za AI-povzetek ni bila sprejeta (HTTP ${primaryResult.httpStatus}).`,
      },
      502,
    );
  }

  const hasDistinctFallback = Boolean(fallbackModel && fallbackModel !== primaryModel);
  if (hasDistinctFallback && Date.now() < deadlineMs - 2000) {
    console.info(
      JSON.stringify({
        event: 'gemini_switching_to_fallback',
        primaryModel,
        fallbackModel,
        primaryHttpStatus: primaryResult.httpStatus,
        primaryRetriesUsed: primaryResult.retriesUsed,
      }),
    );

    const fallbackResult = await callSingleGeminiModel({
      model: fallbackModel,
      isFallback: true,
      apiKey: geminiApiKey,
      requestBody,
      deadlineMs,
    });

    if (fallbackResult.ok && fallbackResult.summaryText) {
      return jsonResponse({
        empty: false,
        summary: fallbackResult.summaryText,
        stats: {
          period,
          periodLabel: formatPeriodLabel(period),
          entryCount,
          totalHours,
          avgWorkers,
          materials: aggregatedMaterials,
        },
        generatedAt: new Date().toISOString(),
      });
    }

    if (
      fallbackResult.isPermanentAuthOrClientError &&
      (fallbackResult.httpStatus === 401 || fallbackResult.httpStatus === 403)
    ) {
      return jsonResponse(
        {
          error:
            'API-ključ GEMINI_API_KEY ni veljaven ali nima ustreznih dovoljenj za storitev Gemini.',
        },
        502,
      );
    }
  }

  return jsonResponse(
    {
      error:
        'Umetna inteligenca je trenutno preobremenjena. Prosimo, poskusite ponovno čez nekaj trenutkov.',
    },
    503,
  );
});
