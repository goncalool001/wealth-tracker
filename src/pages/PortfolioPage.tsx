import { useMemo, useState } from 'react';
import { Plus, PieChart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/common/Skeleton';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ChartCard } from '@/components/charts/ChartCard';
import { AllocationDonut } from '@/components/charts/AllocationDonut';
import { TopHoldingsBar } from '@/components/charts/TopHoldingsBar';
import { PortfolioSummaryCards } from '@/components/portfolio/PortfolioSummaryCards';
import { PORTFOLIO_LINE_ID, PortfolioHistory } from '@/components/portfolio/PortfolioHistory';
import { PortfolioBreakdown } from '@/components/portfolio/PortfolioBreakdown';
import { PositionsTable } from '@/components/portfolio/PositionsTable';
import { TransactionsList } from '@/components/portfolio/TransactionsList';
import { TransactionForm } from '@/components/forms/TransactionForm';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import { usePortfolioHistory, usePortfolioLine } from '@/hooks/useWealthHistory';
import { periodPl } from '@/services/calc/history';
import { rangeStart } from '@/utils/chartRange';
import { todayIso } from '@/utils/date';
import { useUiStore } from '@/store/uiStore';
import { useAccounts } from '@/hooks/useAccounts';
import { useHoldingAccountMap } from '@/hooks/useHoldingAccountMap';
import type { MetadataHolding } from '@/hooks/useAssetMetadata';
import {
  useTransactions,
  useCreateTransaction,
  useUpdateTransaction,
  useDeleteTransaction,
} from '@/hooks/useTransactions';
import { toast } from '@/store/toastStore';
import type { Transaction } from '@/types/transaction';
import type { CreateInput } from '@/types/common';

export function PortfolioPage() {
  const { t } = useTranslation();
  // Read the portfolio from the single derivation layer; the editable
  // transactions list (and refetch) comes straight from the query.
  const { finance, isLoading, isError } = useDerivedFinance();
  const portfolio = finance.portfolio;
  const { data: txData, refetch } = useTransactions();
  const transactions = useMemo(() => txData ?? [], [txData]);
  const { data: accounts } = useAccounts();
  const history = usePortfolioHistory();
  const range = useUiStore((s) => s.chartRange);
  const line = usePortfolioLine();
  const focused = useUiStore((s) => s.focusedHolding);
  const setFocused = useUiStore((s) => s.setFocusedHolding);
  // Picks a holding (again: all of them) and brings the line chart into view.
  const selectHolding = (symbol: string) => {
    setFocused(focused === symbol ? null : symbol);
    document.getElementById(PORTFOLIO_LINE_ID)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const holdingMap = useHoldingAccountMap();
  const createTx = useCreateTransaction();
  const updateTx = useUpdateTransaction();
  const deleteTx = useDeleteTransaction();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const submitting = createTx.isPending || updateTx.isPending;

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (tx: Transaction) => {
    setEditing(tx);
    setFormOpen(true);
  };
  const closeForm = () => setFormOpen(false);

  const handleSubmit = async (input: CreateInput<Transaction>, accountId: string | null) => {
    try {
      if (editing) {
        await updateTx.mutateAsync({ id: editing.id, patch: input });
        toast.success(t('portfolio.updated'));
      } else {
        await createTx.mutateAsync(input);
        toast.success(t('portfolio.created'));
      }
      // Route this symbol's holdings to the chosen account (null = class default).
      if ((accounts ?? []).length > 0) holdingMap.setMapping(input.symbol, accountId);
      closeForm();
    } catch {
      toast.error(t('portfolio.saveError'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteTx.mutateAsync(deleting.id);
      toast.success(t('portfolio.deleted'));
      setDeleting(null);
    } catch {
      toast.error(t('portfolio.deleteError'));
    }
  };

  const addButton = (
    <Button onClick={openCreate}>
      <Plus className="h-4 w-4" />
      {t('portfolio.add')}
    </Button>
  );

  const { positions, summary } = portfolio;
  const hasPositions = positions.length > 0;

  // P/L over the chosen range; all time keeps the portfolio's own total.
  const rangePl =
    range === 'all' ? null : periodPl(history.points, rangeStart(range, todayIso()));
  const periodPlKpi = rangePl
    ? { label: t('portfolio.periodPl', { period: t(`charts.ranges.${range}`) }), ...rangePl }
    : null;

  // Holdings for the exposure breakdown: market value + ISIN (from any transaction
  // of that symbol) so ETFs can be looked up on JustETF.
  const breakdownHoldings = useMemo<MetadataHolding[]>(
    () =>
      positions.map((p) => ({
        symbol: p.symbol,
        assetType: p.assetType === 'cash' ? 'unknown' : p.assetType,
        marketValue: p.marketValueEur,
        isin: transactions.find(
          (tx) => tx.symbol.toUpperCase() === p.symbol.toUpperCase() && tx.isin,
        )?.isin,
      })),
    [positions, transactions],
  );

  const renderBody = () => {
    if (isLoading) {
      return (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Skeleton className="h-[340px] rounded-2xl" />
            <Skeleton className="h-[340px] rounded-2xl" />
          </div>
        </div>
      );
    }

    if (isError) {
      return <ErrorState onRetry={refetch} />;
    }

    if (transactions.length === 0) {
      return (
        <EmptyState
          icon={PieChart}
          title={t('portfolio.empty')}
          description={t('portfolio.emptyBody')}
          action={addButton}
        />
      );
    }

    return (
      <div className="space-y-6">
        <PortfolioSummaryCards summary={summary} periodPl={periodPlKpi} />

        <PortfolioHistory line={line} />

        {hasPositions && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ChartCard title={t('portfolio.allocation')}>
              <AllocationDonut allocationByType={summary.allocationByType} />
            </ChartCard>
            <ChartCard title={t('portfolio.topHoldings')}>
              <TopHoldingsBar
                positions={positions}
                selected={line.focus?.symbol ?? null}
                onSelect={selectHolding}
              />
            </ChartCard>
          </div>
        )}

        {hasPositions && <PortfolioBreakdown holdings={breakdownHoldings} />}

        {hasPositions && (
          <PositionsTable
            positions={positions}
            accounts={accounts ?? []}
            holdingAccountMap={holdingMap.map}
            onAssign={holdingMap.setMapping}
            accountsBySymbol={finance?.accountBalances.accountsBySymbol}
            selected={line.focus?.symbol ?? null}
            onSelect={selectHolding}
          />
        )}

        <TransactionsList transactions={transactions} onEdit={openEdit} onDelete={setDeleting} />
      </div>
    );
  };

  return (
    <div className="animate-slide-up">
      <PageHeader
        title={t('pages.portfolio.title')}
        actions={transactions.length > 0 ? addButton : undefined}
      />

      {renderBody()}

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? t('portfolio.edit') : t('portfolio.new')}
      >
        <TransactionForm
          key={editing?.id ?? 'new'}
          initial={editing ?? undefined}
          submitting={submitting}
          accounts={accounts ?? []}
          initialAccountId={editing ? holdingMap.map[editing.symbol.toUpperCase()] : undefined}
          onSubmit={handleSubmit}
          onCancel={closeForm}
        />
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        title={t('portfolio.deleteTitle')}
        message={t('portfolio.deleteMessage', { symbol: deleting?.symbol ?? '' })}
        confirmLabel={t('common.delete')}
        destructive
        loading={deleteTx.isPending}
      />
    </div>
  );
}
