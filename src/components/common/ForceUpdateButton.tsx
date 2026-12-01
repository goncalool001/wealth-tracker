import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/common/Button';
import { useCurrentUid } from '@/hooks/useCurrentUid';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { writeTodaySnapshots } from '@/hooks/useEnsureSnapshot';
import { toast } from '@/store/toastStore';
import { cn } from '@/utils/cn';

type Phase = 'idle' | 'refreshing' | 'writing';

/**
 * Admin only: re-fetches live prices and price history, then rewrites today's
 * snapshots with the fresh figures, instead of waiting for the next app open
 * or the nightly job. Renders nothing for anyone else.
 */
export function ForceUpdateButton({ className }: { className?: string }) {
  const { t } = useTranslation();
  const isAdmin = useIsAdmin();
  const uid = useCurrentUid();
  const qc = useQueryClient();
  const { finance, isLoading, pricesLoading } = useDerivedFinance();
  const [phase, setPhase] = useState<Phase>('idle');
  // Figures can change while the write is in flight; write only once per click.
  const started = useRef(false);

  // Write once the refetched prices have flowed into the derived figures.
  useEffect(() => {
    if (phase !== 'writing' || started.current || !uid || isLoading || pricesLoading) return;
    started.current = true;
    writeTodaySnapshots(uid, finance)
      .then(() => toast.success(t('charts.updated')))
      .catch(() => toast.error(t('common.error')))
      .finally(() => {
        started.current = false;
        setPhase('idle');
      });
  }, [phase, uid, finance, isLoading, pricesLoading, t]);

  if (!isAdmin) return null;

  const run = async () => {
    setPhase('refreshing');
    try {
      await Promise.all([
        qc.refetchQueries({ queryKey: ['price'] }),
        qc.refetchQueries({ queryKey: ['history'] }),
      ]);
      setPhase('writing');
    } catch {
      toast.error(t('common.error'));
      setPhase('idle');
    }
  };

  const busy = phase !== 'idle';
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => void run()}
      disabled={busy}
      className={className}
      title={t('charts.updateNowHint')}
    >
      <RefreshCw className={cn('h-3.5 w-3.5', busy && 'animate-spin')} aria-hidden />
      {t('charts.updateNow')}
    </Button>
  );
}
