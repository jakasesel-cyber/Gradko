import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '../utils/supabase';

export type AiSummaryPeriod = '7d' | '30d' | 'all';

export interface AiSummaryMaterialStat {
  name: string;
  unit: string;
  totalQuantity: number;
}

export interface AiProjectSummaryResult {
  empty: boolean;
  message?: string;
  summary?: string;
  stats?: {
    period: AiSummaryPeriod;
    periodLabel: string;
    entryCount: number;
    totalHours: number;
    avgWorkers: number;
    materials: AiSummaryMaterialStat[];
  };
  generatedAt?: string;
}

export async function generateProjectAiSummary(
  projectId: string,
  period: AiSummaryPeriod,
): Promise<AiProjectSummaryResult> {
  const { data, error } = await supabase.functions.invoke<AiProjectSummaryResult>(
    'generate-project-summary',
    {
      body: { projectId, period },
    },
  );

  if (error) {
    if (error instanceof FunctionsHttpError) {
      try {
        const errBody = (await error.context.json()) as { error?: string };
        if (errBody?.error) {
          throw new Error(errBody.error);
        }
      } catch (parseErr) {
        if (parseErr instanceof Error && parseErr.message !== error.message) {
          throw parseErr;
        }
      }
    }
    throw new Error(
      'Ustvarjanje AI-povzetka ni uspelo. Preverite, ali je funkcija generate-project-summary objavljena v Supabase.',
    );
  }

  if (!data) {
    throw new Error('Strežnik ni vrnil odgovora za AI-povzetek.');
  }

  return data;
}
