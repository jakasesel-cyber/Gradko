import { useMemo, useState } from 'react';
import { Check, Copy, FileDown, Sparkles } from 'lucide-react';
import type { DailyEntry, Project } from '../../types/gradko';
import {
  generateProjectAiSummary,
  type AiProjectSummaryResult,
  type AiSummaryPeriod,
} from '../../services/aiSummaryService';
import { formatDateSl, formatNumberSl } from '../../utils/formatters';
import { AlertBanner } from '../ui/AlertBanner';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { SelectField } from '../ui/FormFields';

interface ProjectAiSummaryCardProps {
  project: Project;
  entries: DailyEntry[];
}

function getCutoffDateIso(period: AiSummaryPeriod): string | null {
  if (period === 'all') return null;
  const days = period === '7d' ? 7 : 30;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - (days - 1));
  const y = cutoff.getFullYear();
  const m = String(cutoff.getMonth() + 1).padStart(2, '0');
  const d = String(cutoff.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function renderSummaryLines(text: string) {
  const lines = text.split('\n');
  return lines.map((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      return <div key={`sp-${index}`} className="h-2" aria-hidden="true" />;
    }
    if (line.startsWith('## ')) {
      return (
        <h3
          key={`h-${index}`}
          className="font-title text-title-md text-on-surface mt-gutter-sm first:mt-0"
        >
          {line.replace(/^##\s+/, '')}
        </h3>
      );
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      return (
        <p key={`li-${index}`} className="font-body text-body-md text-on-surface-subtle pl-gutter-md relative">
          <span className="absolute left-1.5 text-primary" aria-hidden="true">
            •
          </span>
          {line.replace(/^[-*]\s+/, '').replace(/\*\*/g, '')}
        </p>
      );
    }
    return (
      <p key={`p-${index}`} className="font-body text-body-md text-on-surface-subtle">
        {line.replace(/\*\*/g, '')}
      </p>
    );
  });
}

export function ProjectAiSummaryCard({ project, entries }: ProjectAiSummaryCardProps) {
  const [period, setPeriod] = useState<AiSummaryPeriod>('30d');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [result, setResult] = useState<AiProjectSummaryResult | null>(null);
  const [copied, setCopied] = useState(false);

  const entriesInSelectedPeriod = useMemo(() => {
    const cutoff = getCutoffDateIso(period);
    if (!cutoff) return entries.length;
    return entries.filter((e) => e.date >= cutoff).length;
  }, [entries, period]);

  const handleGenerate = async () => {
    if (loading) return;
    setErrorMessage('');
    setInfoMessage('');
    setCopied(false);

    if (entries.length === 0) {
      setInfoMessage(
        'Projekt še nima evidentiranih dnevnih vnosov, zato AI-povzetka ni mogoče ustvariti.',
      );
      return;
    }

    if (entriesInSelectedPeriod === 0) {
      setInfoMessage(
        'V izbranem obdobju ni dnevnih vnosov. Izberite daljše obdobje ali celoten projekt.',
      );
      return;
    }

    setLoading(true);
    try {
      const response = await generateProjectAiSummary(project.id, period);
      if (response.empty) {
        setResult(null);
        setInfoMessage(
          response.message || 'V izbranem obdobju ni dnevnih vnosov za pripravo povzetka.',
        );
      } else {
        setResult(response);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Pri ustvarjanju AI-povzetka je prišlo do napake.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.summary) return;
    try {
      await navigator.clipboard.writeText(result.summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setErrorMessage('Kopiranje v odložišče v tem brskalniku ni uspelo.');
    }
  };

  const handleExportPdf = () => {
    if (!result?.summary) return;
    document.body.classList.add('print-ai-summary-only');
    const cleanup = () => {
      document.body.classList.remove('print-ai-summary-only');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1000);
  };

  return (
    <Card className="flex flex-col gap-gutter-md ai-summary-print-area">
      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-gutter-md no-print">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-gutter-sm">
            <Sparkles className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <h2 className="font-headline text-headline-md text-on-surface">
              AI-povzetek napredka
            </h2>
          </div>
          <p className="font-body text-body-sm text-on-surface-muted">
            Samodejni strokovni povzetek opravljenih del, ur, porabe materiala in opomb brez osebnih podatkov ali fotografij.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-gutter-sm">
          <div className="w-full sm:w-52">
            <SelectField
              label="Obdobje"
              value={period}
              onChange={(e) => {
                setPeriod(e.target.value as AiSummaryPeriod);
                setErrorMessage('');
                setInfoMessage('');
              }}
              disabled={loading}
            >
              <option value="7d">Zadnjih 7 dni</option>
              <option value="30d">Zadnjih 30 dni</option>
              <option value="all">Celoten projekt</option>
            </SelectField>
          </div>

          <Button
            type="button"
            onClick={handleGenerate}
            loading={loading}
            loadingText="Pripravljam povzetek ..."
            disabled={entries.length === 0}
            icon={<Sparkles className="w-[18px] h-[18px]" aria-hidden="true" />}
          >
            Ustvari AI-povzetek
          </Button>
        </div>
      </header>

      {entries.length === 0 && (
        <p className="font-body text-body-sm text-on-surface-muted">
          Projekt še nima dnevnih vnosov. Dodajte vsaj en dnevni vnos, da omogočite pripravo AI-povzetka.
        </p>
      )}

      {errorMessage && (
        <AlertBanner
          tone="error"
          title="Napaka pri AI-povzetku"
          message={errorMessage}
          onClose={() => setErrorMessage('')}
        />
      )}

      {infoMessage && (
        <AlertBanner
          tone="info"
          message={infoMessage}
          onClose={() => setInfoMessage('')}
        />
      )}

      {result?.summary && result.stats && (
        <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-outline">
          {/* Glava za tisk PDF */}
          <div className="hidden print:flex flex-col gap-1 pb-gutter-sm border-b border-outline">
            <h1 className="font-headline text-headline-lg text-on-surface">
              AI-povzetek napredka projekta — {project.name}
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Obdobje: {result.stats.periodLabel} · Lokacija: {project.location}
              {result.generatedAt
                ? ` · Ustvarjeno: ${formatDateSl(result.generatedAt.slice(0, 10))}`
                : ''}
            </p>
          </div>

          {/* Programsko izračunani kazalniki */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
            <div className="rounded-lg border border-outline bg-surface-subtle p-gutter-sm flex flex-col">
              <span className="font-label text-label-md text-on-surface-muted">
                Obdobje in vnosi
              </span>
              <span className="font-title text-title-md text-on-surface tabular-nums">
                {result.stats.periodLabel} ({result.stats.entryCount})
              </span>
            </div>
            <div className="rounded-lg border border-outline bg-surface-subtle p-gutter-sm flex flex-col">
              <span className="font-label text-label-md text-on-surface-muted">
                Skupne delovne ure
              </span>
              <span className="font-title text-title-md text-primary tabular-nums">
                {formatNumberSl(result.stats.totalHours)} ur
              </span>
            </div>
            <div className="rounded-lg border border-outline bg-surface-subtle p-gutter-sm flex flex-col">
              <span className="font-label text-label-md text-on-surface-muted">
                Vrste materialov
              </span>
              <span className="font-title text-title-md text-on-surface tabular-nums">
                {result.stats.materials.length}
              </span>
            </div>
          </div>

          {/* Vsebina povzetka */}
          <div className="rounded-lg border border-outline bg-surface p-gutter-md flex flex-col gap-1">
            {renderSummaryLines(result.summary)}
          </div>

          {/* Dejanja */}
          <div className="flex flex-wrap items-center justify-end gap-gutter-sm no-print">
            <Button
              type="button"
              variant="secondary"
              onClick={handleCopy}
              icon={
                copied ? (
                  <Check className="w-[18px] h-[18px] text-success" aria-hidden="true" />
                ) : (
                  <Copy className="w-[18px] h-[18px]" aria-hidden="true" />
                )
              }
            >
              {copied ? 'Kopirano' : 'Kopiraj povzetek'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleExportPdf}
              icon={<FileDown className="w-[18px] h-[18px]" aria-hidden="true" />}
            >
              Izvozi v PDF
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
