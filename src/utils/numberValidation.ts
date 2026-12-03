export const WORKERS_MIN = 0;
export const WORKERS_MAX = 9999;

export const HOURS_MIN = 0;
export const HOURS_MAX = 99999.99;

export const MATERIAL_QTY_MIN = 0.01;
export const MATERIAL_QTY_MAX = 999999.99;

export type NumericParseResult =
  | { ok: true; value: number }
  | { ok: false; error: string };

const INTEGER_REGEX = /^\d+$/;
const DECIMAL_REGEX = /^\d+(?:[.,]\d+)?$/;

export function parseWorkersCount(raw: string): NumericParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Vnesite število delavcev (od 0 do 9.999).' };
  }
  if (trimmed.startsWith('-')) {
    return { ok: false, error: 'Število delavcev ne more biti negativno.' };
  }
  if (/[eE]/.test(trimmed)) {
    return { ok: false, error: 'Znanstveni zapis števil ni dovoljen.' };
  }
  if (/[.,]/.test(trimmed)) {
    return { ok: false, error: 'Število delavcev mora biti celo število brez decimalnih mest.' };
  }
  if (!INTEGER_REGEX.test(trimmed)) {
    return { ok: false, error: 'Vnesite veljavno celo število (od 0 do 9.999).' };
  }

  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < WORKERS_MIN) {
    return { ok: false, error: 'Vnesite veljavno celo število (od 0 do 9.999).' };
  }
  if (parsed > WORKERS_MAX) {
    return { ok: false, error: 'Število delavcev je lahko največ 9.999.' };
  }
  return { ok: true, value: parsed };
}

function parseStrictDecimal(
  raw: string,
  options: {
    emptyError: string;
    negativeError: string;
    min: number;
    minError: string;
    max: number;
    maxError: string;
  },
): NumericParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: options.emptyError };
  }
  if (trimmed.startsWith('-')) {
    return { ok: false, error: options.negativeError };
  }
  if (/[eE]/.test(trimmed)) {
    return { ok: false, error: 'Znanstveni zapis števil ni dovoljen.' };
  }
  if (!DECIMAL_REGEX.test(trimmed)) {
    return { ok: false, error: 'Vnesite veljavno število (uporabite piko ali vejico).' };
  }

  const [, fractionalPart = ''] = trimmed.split(/[.,]/);
  if (fractionalPart.length > 2) {
    return { ok: false, error: 'Dovoljeni sta največ dve decimalni mesti.' };
  }

  const normalized = trimmed.replace(',', '.');
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return { ok: false, error: 'Vnesite veljavno število.' };
  }
  if (parsed < options.min) {
    return { ok: false, error: options.minError };
  }
  if (parsed > options.max) {
    return { ok: false, error: options.maxError };
  }

  return { ok: true, value: parsed };
}

export function parseWorkHours(raw: string): NumericParseResult {
  return parseStrictDecimal(raw, {
    emptyError: 'Vnesite skupno število delovnih ur (od 0 do 99.999,99).',
    negativeError: 'Skupno število delovnih ur ne more biti negativno.',
    min: HOURS_MIN,
    minError: 'Skupno število delovnih ur ne more biti negativno.',
    max: HOURS_MAX,
    maxError: 'Skupno število delovnih ur je lahko največ 99.999,99.',
  });
}

export function parseMaterialQuantity(raw: string): NumericParseResult {
  return parseStrictDecimal(raw, {
    emptyError: 'Vnesite količino materiala (od 0,01 do 999.999,99).',
    negativeError: 'Količina materiala ne more biti negativna.',
    min: MATERIAL_QTY_MIN,
    minError: 'Količina materiala mora biti najmanj 0,01.',
    max: MATERIAL_QTY_MAX,
    maxError: 'Količina materiala je lahko največ 999.999,99.',
  });
}

export function hasAtMostTwoDecimals(value: number): boolean {
  if (!Number.isFinite(value)) return false;
  return Math.round(value * 100) === Number((value * 100).toFixed(6));
}
