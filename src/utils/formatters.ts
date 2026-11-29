/**
 * Oblikuje ISO datum (YYYY-MM-DD) v slovenski zapis DD. MM. YYYY.
 * Če je vhod že v slovenskem zapisu, ga vrne nespremenjenega.
 */
export function formatDateSl(dateValue: string): string {
  if (!dateValue) return '—';
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue.trim());
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${day}. ${month}. ${year}`;
  }
  return dateValue;
}

/**
 * Pretvori slovenski zapis datuma (DD. MM. YYYY) v ISO obliko (YYYY-MM-DD) za input[type="date"].
 */
export function toIsoDate(dateValue: string): string {
  if (!dateValue) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue.trim())) {
    return dateValue.trim();
  }
  const slMatch = /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/.exec(dateValue.trim());
  if (slMatch) {
    const [, day, month, year] = slMatch;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  return '';
}

/**
 * Preveri, ali je datum veljaven (ISO YYYY-MM-DD ali slovenski DD. MM. YYYY).
 */
export function isValidSlOrIsoDate(dateValue: string): boolean {
  const iso = toIsoDate(dateValue);
  if (!iso) return false;
  const parsed = new Date(`${iso}T00:00:00`);
  return !Number.isNaN(parsed.getTime());
}

/**
 * Oblikuje celo ali decimalno število po slovenskih pravilih (pika za tisočice, vejica za decimalke).
 */
export function formatNumberSl(value: number, maxFractionDigits = 2): string {
  return new Intl.NumberFormat('sl-SI', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

/**
 * Pravilna slovenska oblika samostalnika glede na število vnosov.
 */
export function formatEntryCountLabel(count: number): string {
  const mod100 = count % 100;
  if (mod100 === 1) return `${count} vnos`;
  if (mod100 === 2) return `${count} vnosa`;
  if (mod100 === 3 || mod100 === 4) return `${count} vnosi`;
  return `${count} vnosov`;
}
