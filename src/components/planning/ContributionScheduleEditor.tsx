import { Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/common/Button';
import { TextField, SelectField, type SelectOption } from '@/components/forms/fields';
import type {
  ContributionFrequency,
  ContributionMode,
  ContributionPhase,
  ContributionTiming,
} from '@/services/calc/planning';

interface ContributionScheduleEditorProps {
  schedule: ContributionPhase[];
  onChange: (schedule: ContributionPhase[]) => void;
  idPrefix: string;
}

/**
 * Keeps the schedule contiguous and ordered by construction: `fromYear` is
 * derived (read-only) and `toYear` is clamped to ≥ `fromYear`, so gaps, overlaps
 * and invalid ranges are impossible — there is nothing to validate or warn about.
 */
function normalize(phases: ContributionPhase[]): ContributionPhase[] {
  const out: ContributionPhase[] = [];
  for (let i = 0; i < phases.length; i += 1) {
    const fromYear = i === 0 ? 1 : out[i - 1].toYear + 1;
    out.push({ ...phases[i], fromYear, toYear: Math.max(fromYear, phases[i].toYear) });
  }
  return out;
}

export function ContributionScheduleEditor({
  schedule,
  onChange,
  idPrefix,
}: ContributionScheduleEditorProps) {
  const { t } = useTranslation();

  const modeOptions: SelectOption[] = [
    { value: 'amount', label: t('planning.schedule.modes.amount') },
    { value: 'percentOfSalary', label: t('planning.schedule.modes.percentOfSalary') },
  ];
  const freqOptions: SelectOption[] = [
    { value: 'monthly', label: t('planning.schedule.frequencies.monthly') },
    { value: 'annual', label: t('planning.schedule.frequencies.annual') },
  ];
  const timingOptions: SelectOption[] = [
    { value: 'begin', label: t('planning.schedule.timings.begin') },
    { value: 'end', label: t('planning.schedule.timings.end') },
  ];

  const updatePhase = (index: number, patch: Partial<ContributionPhase>) => {
    onChange(normalize(schedule.map((phase, i) => (i === index ? { ...phase, ...patch } : phase))));
  };

  const addPhase = () => {
    const last = schedule[schedule.length - 1];
    onChange(
      normalize([
        ...schedule,
        {
          fromYear: (last?.toYear ?? 0) + 1,
          toYear: (last?.toYear ?? 0) + 10,
          mode: last?.mode ?? 'amount',
          value: last?.value ?? 0,
          frequency: last?.frequency ?? 'monthly',
          timing: last?.timing ?? 'end',
        },
      ]),
    );
  };

  const removePhase = (index: number) => {
    if (schedule.length <= 1) return;
    onChange(normalize(schedule.filter((_, i) => i !== index)));
  };

  const num = (value: string): number => {
    const n = Number(value);
    return Number.isNaN(n) ? 0 : n;
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-content">{t('planning.schedule.title')}</h4>
        <Button type="button" variant="ghost" size="sm" onClick={addPhase}>
          <Plus className="h-4 w-4" />
          {t('planning.schedule.add')}
        </Button>
      </div>

      {schedule.map((phase, index) => (
        <div key={index} className="rounded-xl border border-border bg-surface-2/40 p-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <TextField
              id={`${idPrefix}-from-${index}`}
              label={t('planning.schedule.fromYear')}
              type="number"
              value={String(phase.fromYear)}
              onChange={() => undefined}
              disabled
            />
            <TextField
              id={`${idPrefix}-to-${index}`}
              label={t('planning.schedule.toYear')}
              type="number"
              inputMode="numeric"
              value={String(phase.toYear)}
              onChange={(v) => updatePhase(index, { toYear: num(v) })}
            />
            <SelectField
              id={`${idPrefix}-mode-${index}`}
              label={t('planning.schedule.mode')}
              value={phase.mode}
              onChange={(v) => updatePhase(index, { mode: v as ContributionMode })}
              options={modeOptions}
            />
            <TextField
              id={`${idPrefix}-value-${index}`}
              label={
                phase.mode === 'percentOfSalary'
                  ? t('planning.schedule.modes.percentOfSalary')
                  : t('planning.schedule.modes.amount')
              }
              type="number"
              inputMode="decimal"
              step="any"
              value={String(phase.value)}
              onChange={(v) => updatePhase(index, { value: num(v) })}
            />
            <SelectField
              id={`${idPrefix}-freq-${index}`}
              label={t('planning.schedule.frequency')}
              value={phase.frequency}
              onChange={(v) => updatePhase(index, { frequency: v as ContributionFrequency })}
              options={freqOptions}
            />
            <SelectField
              id={`${idPrefix}-timing-${index}`}
              label={t('planning.schedule.timing')}
              value={phase.timing}
              onChange={(v) => updatePhase(index, { timing: v as ContributionTiming })}
              options={timingOptions}
            />
          </div>

          {schedule.length > 1 && (
            <button
              type="button"
              onClick={() => removePhase(index)}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-content-muted transition hover:text-negative"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('planning.schedule.remove')}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
